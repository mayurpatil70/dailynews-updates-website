// Single request handler for every /api/* route. Works as a Vercel function and under Express.
const { getDb } = require('./db');
const { ensureSchema } = require('./schema');
const auth = require('./auth');
const { DEFAULT_SETTINGS, PRIVATE_KEYS, sanitizeSettings } = require('./settings');
const C = require('./constants');
const U = require('./util');
const { validateSubmission } = require('./donorForm');

class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}
const bad = (msg, details) => new HttpError(400, msg, details);

// ---------------------------------------------------------------- request helpers
async function readBody(req) {
  if (req.body !== undefined && req.body !== null && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body;
  }
  if (typeof req.body === 'string') return req.body ? JSON.parse(req.body) : {};
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > 8 * 1024 * 1024) throw new HttpError(413, 'Request body too large');
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch (e) {
    throw bad('Invalid JSON body');
  }
}

function send(res, status, payload, headers = {}) {
  res.statusCode = status;
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  if (Buffer.isBuffer(payload) || typeof payload === 'string') {
    res.end(payload);
    return;
  }
  if (!headers['Content-Type']) res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function requireAdmin(req) {
  const h = req.headers.authorization || req.headers.Authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  const payload = auth.verifyToken(token);
  if (!payload) throw new HttpError(401, 'Unauthorized: please log in again');
  return payload;
}

// ---------------------------------------------------------------- settings
async function loadSettings(db, { includePrivate = false } = {}) {
  const rows = await db.query('SELECT key, value FROM settings');
  const out = { ...DEFAULT_SETTINGS };
  for (const r of rows) {
    if (PRIVATE_KEYS.has(r.key) && !includePrivate) continue;
    out[r.key] = r.value;
  }
  return out;
}

async function saveSetting(db, key, value) {
  await db.query(
    `INSERT INTO settings (key, value, updated_at) VALUES ($1, $2::jsonb, now())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
    [key, JSON.stringify(value)]
  );
}

// ---------------------------------------------------------------- generic CRUD resources
const T = { text: 500, long: 200000 };

function cleanValue(type, v, field) {
  switch (type) {
    case 'text':
      return String(v ?? '').trim().slice(0, T.text);
    case 'long':
      return String(v ?? '').slice(0, T.long);
    case 'bool':
      return v === true || v === 'true' || v === 1 || v === '1';
    case 'int':
      if (v === '' || v === null || v === undefined) return null;
      if (!Number.isFinite(Number(v))) throw bad(`${field} must be a number`);
      return Math.trunc(Number(v));
    case 'object':
      return JSON.stringify(v && typeof v === 'object' && !Array.isArray(v) ? v : {});
    case 'json':
      return JSON.stringify(Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean).slice(0, 30) : []);
    case 'timestamp': {
      if (!v) return new Date().toISOString();
      const d = new Date(v);
      if (Number.isNaN(d.getTime())) throw bad(`${field} is not a valid date`);
      return d.toISOString();
    }
    case 'date':
      if (!v) return '';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(v))) throw bad(`${field} must be YYYY-MM-DD`);
      return String(v);
    case 'image': {
      const s = String(v ?? '').trim();
      if (s && !/^\/api\/media\/\d+$/.test(s) && !/^https:\/\//.test(s) && !/^\/[\w./-]+\.(png|jpe?g|webp|gif)$/i.test(s)) {
        throw bad(`${field} must be an uploaded image`);
      }
      return s;
    }
    default:
      return v;
  }
}

const CAST = { json: '::jsonb', object: '::jsonb', timestamp: '::timestamptz' };

function pickFields(fields, body) {
  const out = {};
  for (const [k, type] of Object.entries(fields)) {
    if (Object.prototype.hasOwnProperty.call(body, k)) out[k] = cleanValue(type, body[k], k);
  }
  return out;
}

async function uniqueSlug(db, table, base, { scopeCol, scopeVal, excludeId } = {}) {
  const root = base || `item-${Date.now().toString(36)}`;
  let candidate = root;
  for (let i = 2; i < 200; i++) {
    const params = [candidate];
    let where = 'slug = $1';
    if (scopeCol) {
      params.push(scopeVal);
      where += ` AND ${scopeCol} = $${params.length}`;
    }
    if (excludeId) {
      params.push(excludeId);
      where += ` AND id <> $${params.length}`;
    }
    const rows = await db.query(`SELECT 1 FROM ${table} WHERE ${where} LIMIT 1`, params);
    if (!rows.length) return candidate;
    candidate = `${root}-${i}`;
  }
  return `${root}-${Date.now().toString(36)}`;
}

const RESOURCES = {
  articles: {
    table: 'articles',
    order: 'published_at DESC, id DESC',
    fields: {
      slug: 'text', title_hi: 'text', title_en: 'text', summary_hi: 'long', summary_en: 'long',
      content_hi: 'long', content_en: 'long', category: 'text', district: 'text', image_url: 'image',
      author_hi: 'text', author_en: 'text', tags: 'json', is_breaking: 'bool', is_featured: 'bool', is_published: 'bool',
      seo_title: 'text', seo_description: 'text', published_at: 'timestamp',
    },
    async prepare(db, data, existing) {
      const merged = { ...(existing || {}), ...data };
      if (!merged.title_hi && !merged.title_en) throw bad('Headline is required (Hindi or English)');
      if (!C.CATEGORIES.includes(merged.category)) throw bad('Please choose a valid category');
      if (merged.category === 'uttarakhand') {
        if (!C.UTTARAKHAND_DISTRICTS.includes(merged.district)) throw bad('Please choose one of the 12 Uttarakhand districts');
      } else if (merged.category === 'pithoragarh') {
        data.district = 'pithoragarh';
      } else {
        data.district = null;
      }
      if ('slug' in data || !existing) {
        const base = U.slugify(data.slug || merged.title_en || merged.title_hi);
        data.slug = await uniqueSlug(db, 'articles', base, { excludeId: existing && existing.id });
      }
      return data;
    },
  },
  breaking: {
    table: 'breaking_news',
    order: 'sort_order ASC, id DESC',
    fields: { text_hi: 'text', text_en: 'text', article_id: 'int', link_url: 'text', is_active: 'bool', sort_order: 'int' },
    async prepare(db, data, existing) {
      const merged = { ...(existing || {}), ...data };
      if (!merged.text_hi && !merged.text_en) throw bad('Breaking news text is required');
      if (data.link_url && !/^(https?:\/\/|\/)/.test(data.link_url)) throw bad('Link must start with http(s):// or /');
      if (data.article_id) {
        const rows = await db.query('SELECT 1 FROM articles WHERE id = $1', [data.article_id]);
        if (!rows.length) throw bad('Linked article does not exist');
      }
      if ('sort_order' in data && data.sort_order === null) data.sort_order = 0;
      return data;
    },
  },
  shows: {
    table: 'shows',
    pk: 'slug',
    noCreate: true,
    noDelete: true,
    order: 'sort_order ASC',
    fields: {
      name_hi: 'text', name_en: 'text', tagline_hi: 'text', tagline_en: 'text', description_hi: 'long',
      description_en: 'long', image_url: 'image', youtube_playlist_url: 'text', sort_order: 'int',
    },
    async prepare(db, data) {
      if ('name_en' in data && !data.name_en) throw bad('Show name (English) is required');
      if ('name_hi' in data && !data.name_hi) throw bad('Show name (Hindi) is required');
      if ('sort_order' in data && data.sort_order === null) data.sort_order = 0;
      return data;
    },
  },
  episodes: {
    table: 'episodes',
    order: "episode_date DESC, id DESC",
    fields: {
      show_slug: 'text', slug: 'text', episode_number: 'int', title_hi: 'text', title_en: 'text',
      description_hi: 'long', description_en: 'long', article_hi: 'long', article_en: 'long',
      youtube_url: 'text', thumbnail_url: 'image', episode_date: 'date', is_published: 'bool',
    },
    async prepare(db, data, existing) {
      const merged = { ...(existing || {}), ...data };
      if (!C.SHOWS.includes(merged.show_slug)) throw bad('Please choose a valid Soar Special show');
      if (!merged.title_hi && !merged.title_en) throw bad('Episode title is required (Hindi or English)');
      if ('youtube_url' in data || !existing) {
        const id = U.parseYouTubeId(merged.youtube_url);
        if (!id) throw bad('Please paste a valid YouTube video link');
        data.youtube_id = id;
      }
      if (!merged.episode_date) data.episode_date = U.istToday();
      if ('slug' in data || !existing || 'show_slug' in data) {
        const base = U.slugify(data.slug || merged.title_en || merged.title_hi);
        data.slug = await uniqueSlug(db, 'episodes', base, {
          scopeCol: 'show_slug', scopeVal: merged.show_slug, excludeId: existing && existing.id,
        });
      }
      return data;
    },
  },
  videos: {
    table: 'videos',
    order: 'sort_order ASC, created_at DESC',
    fields: { youtube_url: 'text', title_hi: 'text', title_en: 'text', thumbnail_url: 'image', is_active: 'bool', sort_order: 'int' },
    async prepare(db, data, existing) {
      if ('youtube_url' in data || !existing) {
        const id = U.parseYouTubeId(data.youtube_url ?? (existing && existing.youtube_url));
        if (!id) throw bad('Please paste a valid YouTube video link');
        data.youtube_id = id;
      }
      if ('sort_order' in data && data.sort_order === null) data.sort_order = 0;
      return data;
    },
  },
  ads: {
    table: 'ads',
    order: 'sort_order ASC, id DESC',
    fields: {
      title_hi: 'text', title_en: 'text', image_url: 'image', link_url: 'text', ad_type: 'text', area: 'text',
      advertiser: 'text', phone: 'text', placement: 'text', start_date: 'date', end_date: 'date', is_active: 'bool', sort_order: 'int',
    },
    async prepare(db, data, existing) {
      const merged = { ...(existing || {}), ...data };
      if (!merged.image_url) throw bad('Please upload the advertisement image');
      if (!['area', 'paid'].includes(merged.ad_type || 'paid')) throw bad('Ad type must be area or paid');
      if (!['popup', 'banner', 'both'].includes(merged.placement || 'both')) throw bad('Placement must be popup, banner or both');
      if (data.link_url && !/^(https?:\/\/|tel:|\/)/.test(data.link_url)) throw bad('Link must start with https://, tel: or /');
      if (merged.start_date && merged.end_date && merged.end_date < merged.start_date) throw bad('End date must be after start date');
      if ('sort_order' in data && data.sort_order === null) data.sort_order = 0;
      return data;
    },
  },
  quotes: {
    table: 'quotes',
    order: 'id DESC',
    fields: { text_hi: 'long', text_en: 'long', author_hi: 'text', author_en: 'text', show_on: 'date', is_active: 'bool' },
    async prepare(db, data, existing) {
      const merged = { ...(existing || {}), ...data };
      if (!String(merged.text_hi || '').trim() && !String(merged.text_en || '').trim()) throw bad('Quote text is required');
      return data;
    },
  },
  donors: {
    table: 'donors',
    order: 'created_at DESC',
    fields: {
      full_name: 'text', blood_group: 'text', district: 'text', area: 'text', mobile: 'text', available: 'bool',
      share_phone: 'bool', consent: 'bool', status: 'text', is_active: 'bool', notes: 'long', last_donation: 'date', extra: 'object',
    },
    async prepare(db, data, existing) {
      validateDonor({ ...(existing || {}), ...data }, { requireConsent: !existing });
      if ('mobile' in data) data.mobile = U.normalizeMobile(data.mobile);
      return data;
    },
  },
};
// extra computed columns that may be written by prepare()
const EXTRA_COLS = { articles: [], episodes: ['youtube_id'], videos: ['youtube_id'] };

function writeColumns(cfg, name, data) {
  const allowed = new Set([...Object.keys(cfg.fields), ...(EXTRA_COLS[name] || [])]);
  return Object.keys(data).filter((k) => allowed.has(k));
}

async function createRow(db, name, body) {
  const cfg = RESOURCES[name];
  let data = pickFields(cfg.fields, body);
  data = await cfg.prepare(db, data, null);
  const cols = writeColumns(cfg, name, data);
  const params = cols.map((c) => data[c]);
  const ph = cols.map((c, i) => `$${i + 1}${CAST[cfg.fields[c]] || ''}`);
  const rows = await db.query(
    `INSERT INTO ${cfg.table} (${cols.join(', ')}) VALUES (${ph.join(', ')}) RETURNING *`,
    params
  );
  return rows[0];
}

async function getRow(db, name, id) {
  const cfg = RESOURCES[name];
  const rows = await db.query(`SELECT * FROM ${cfg.table} WHERE ${cfg.pk || 'id'} = $1`, [id]);
  if (!rows.length) throw new HttpError(404, 'Not found');
  return rows[0];
}

async function updateRow(db, name, id, body) {
  const cfg = RESOURCES[name];
  const existing = await getRow(db, name, id);
  let data = pickFields(cfg.fields, body);
  data = await cfg.prepare(db, data, existing);
  const cols = writeColumns(cfg, name, data);
  if (!cols.length) return existing;
  const params = cols.map((c) => data[c]);
  const sets = cols.map((c, i) => `${c} = $${i + 1}${CAST[cfg.fields[c]] || ''}`);
  params.push(id);
  const rows = await db.query(
    `UPDATE ${cfg.table} SET ${sets.join(', ')}, updated_at = now() WHERE ${cfg.pk || 'id'} = $${params.length} RETURNING *`,
    params
  );
  return rows[0];
}

async function deleteRow(db, name, id) {
  const cfg = RESOURCES[name];
  const rows = await db.query(`DELETE FROM ${cfg.table} WHERE ${cfg.pk || 'id'} = $1 RETURNING ${cfg.pk || 'id'}`, [id]);
  if (!rows.length) throw new HttpError(404, 'Not found');
  return { deleted: true };
}

// ---------------------------------------------------------------- donors
function validateDonor(d, { requireConsent }) {
  const errors = {};
  const name = String(d.full_name || '').trim();
  if (name.length < 2 || name.length > 80) errors.full_name = 'Name must be 2–80 characters';
  if (!C.BLOOD_GROUPS.includes(d.blood_group)) errors.blood_group = 'Choose a valid blood group';
  if (!C.ALL_DISTRICTS.includes(d.district) && d.district !== 'other') errors.district = 'Choose a district';
  if (!/^[6-9]\d{9}$/.test(U.normalizeMobile(d.mobile))) errors.mobile = 'Enter a valid 10-digit Indian mobile number';
  if (requireConsent && d.consent !== true) errors.consent = 'Consent is required to register';
  if (d.status && !['pending', 'approved', 'rejected'].includes(d.status)) errors.status = 'Invalid status';
  if (Object.keys(errors).length) throw bad('Please fix the highlighted fields', errors);
}

function publicDonor(d) {
  return {
    id: d.id,
    full_name: d.full_name,
    blood_group: d.blood_group,
    district: d.district,
    area: d.area,
    available: d.available,
    share_phone: d.share_phone,
    mobile: d.share_phone ? d.mobile : U.maskMobile(d.mobile),
    last_donation: d.last_donation,
  };
}

// ---------------------------------------------------------------- article helpers
const LIST_COLS = `id, slug, title_hi, title_en, summary_hi, summary_en, category, district, image_url, author_hi, author_en,
  tags, is_breaking, is_featured, views, published_at, updated_at`;

async function listArticles(db, q = {}) {
  const where = ['is_published = true'];
  const params = [];
  const add = (sql, v) => {
    params.push(v);
    where.push(sql.replace('?', `$${params.length}`));
  };
  if (q.category && q.category !== 'all') add('category = ?', q.category);
  if (q.district) add('district = ?', q.district);
  if (q.featured === '1') where.push('is_featured = true');
  if (q.date && /^\d{4}-\d{2}-\d{2}$/.test(q.date)) add("to_char(published_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') = ?", q.date);
  if (q.q) {
    params.push(`%${String(q.q).slice(0, 100)}%`);
    const p = `$${params.length}`;
    where.push(`(title_hi ILIKE ${p} OR title_en ILIKE ${p} OR summary_hi ILIKE ${p} OR summary_en ILIKE ${p})`);
  }
  const limit = Math.min(Math.max(parseInt(q.limit, 10) || 24, 1), 100);
  const offset = Math.max(parseInt(q.offset, 10) || 0, 0);
  const order = q.sort === 'views' ? 'views DESC, published_at DESC' : 'published_at DESC, id DESC';
  const rows = await db.query(
    `SELECT ${LIST_COLS}, count(*) OVER()::int AS total_count FROM articles WHERE ${where.join(' AND ')}
     ORDER BY ${order} LIMIT ${limit} OFFSET ${offset}`,
    params
  );
  const total = rows[0] ? rows[0].total_count : 0;
  rows.forEach((r) => delete r.total_count);
  return { items: rows, total, limit, offset };
}

async function breakingItems(db) {
  const rows = await db.query(
    `SELECT b.id, b.text_hi, b.text_en, b.link_url, b.article_id, a.slug AS article_slug
     FROM breaking_news b LEFT JOIN articles a ON a.id = b.article_id AND a.is_published = true
     WHERE b.is_active = true ORDER BY b.sort_order ASC, b.id DESC LIMIT 20`
  );
  if (rows.length) return rows;
  const fallback = await db.query(
    `SELECT id AS article_id, slug AS article_slug, title_hi AS text_hi, title_en AS text_en
     FROM articles WHERE is_published = true AND is_breaking = true ORDER BY published_at DESC LIMIT 8`
  );
  return fallback.map((r) => ({ ...r, id: `a${r.article_id}`, link_url: '' }));
}

async function quoteOfTheDay(db, settings) {
  if (settings.quoteMode === 'fixed' && settings.fixedQuoteId) {
    const rows = await db.query('SELECT * FROM quotes WHERE id = $1', [settings.fixedQuoteId]);
    if (rows[0]) return rows[0];
  }
  const today = U.istToday();
  const dated = await db.query('SELECT * FROM quotes WHERE is_active = true AND show_on = $1 ORDER BY id DESC LIMIT 1', [today]);
  if (dated[0]) return dated[0];
  const all = await db.query("SELECT * FROM quotes WHERE is_active = true AND show_on = '' ORDER BY id ASC");
  if (!all.length) return null;
  const dayIndex = Math.floor(new Date(`${today}T00:00:00Z`).getTime() / 86400000);
  return all[dayIndex % all.length];
}

// ---------------------------------------------------------------- YouTube RSS (optional auto feed)
const feedCache = new Map();
async function channelFeed(channelId) {
  if (!/^UC[\w-]{22}$/.test(channelId || '')) return [];
  const hit = feedCache.get(channelId);
  if (hit && Date.now() - hit.at < 30 * 60 * 1000) return hit.items;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4000);
    const r = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!r.ok) throw new Error(`feed ${r.status}`);
    const xml = await r.text();
    const items = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].slice(0, 12).map((m) => {
      const e = m[1];
      const id = (e.match(/<yt:videoId>([^<]+)<\/yt:videoId>/) || [])[1] || '';
      const title = ((e.match(/<title>([^<]*)<\/title>/) || [])[1] || '')
        .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
      const published = (e.match(/<published>([^<]+)<\/published>/) || [])[1] || '';
      return { id: `yt-${id}`, youtube_id: id, youtube_url: `https://www.youtube.com/watch?v=${id}`, title_hi: title, title_en: title, created_at: published, source: 'channel' };
    }).filter((v) => v.youtube_id);
    feedCache.set(channelId, { at: Date.now(), items });
    return items;
  } catch (e) {
    return hit ? hit.items : [];
  }
}

// ---------------------------------------------------------------- uploads
const MAGIC = {
  'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/png': (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  'image/gif': (b) => b.slice(0, 4).toString('ascii') === 'GIF8',
  'image/webp': (b) => b.slice(0, 4).toString('ascii') === 'RIFF' && b.slice(8, 12).toString('ascii') === 'WEBP',
};
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

async function saveUpload(db, body) {
  const m = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(String(body.data || ''));
  if (!m) throw bad('Only image files (JPG, PNG, WEBP, GIF) can be uploaded');
  const mime = m[1];
  const buf = Buffer.from(m[2], 'base64');
  if (!buf.length) throw bad('Empty file');
  if (buf.length > MAX_IMAGE_BYTES) throw new HttpError(413, 'Image is too large (max 3 MB after compression)');
  if (!MAGIC[mime](buf)) throw bad('File content is not a valid image');
  const rows = await db.query(
    'INSERT INTO media (mime, data, size, original_name) VALUES ($1, $2, $3, $4) RETURNING id, mime, size',
    [mime, m[2], buf.length, String(body.name || '').slice(0, 200)]
  );
  return { ...rows[0], url: `/api/media/${rows[0].id}` };
}

// ---------------------------------------------------------------- login throttle
const attempts = new Map();
function throttle(ip) {
  const now = Date.now();
  const rec = attempts.get(ip) || { n: 0, at: now };
  if (now - rec.at > 10 * 60 * 1000) {
    rec.n = 0;
    rec.at = now;
  }
  rec.n += 1;
  attempts.set(ip, rec);
  if (rec.n > 20) throw new HttpError(429, 'Too many login attempts. Try again in a few minutes.');
}

// ---------------------------------------------------------------- routes
const routes = [];
const route = (method, pattern, handler, status = 200) => {
  const keys = [];
  const re = new RegExp(`^${pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; })}/?$`);
  const admin = pattern.startsWith('/api/admin/') && pattern !== '/api/admin/login';
  routes.push({ method, re, keys, handler, status, admin });
};

// --- public
route('GET', '/api/health', async ({ db }) => {
  await db.query('SELECT 1');
  return { status: 'ok', driver: db.driver, time: new Date().toISOString() };
});

route('GET', '/api/bootstrap', async ({ db }) => {
  const settings = await loadSettings(db);
  const [breaking, shows, quote] = await Promise.all([
    breakingItems(db),
    db.query('SELECT * FROM shows ORDER BY sort_order ASC'),
    quoteOfTheDay(db, settings),
  ]);
  return { settings, breaking, shows, quote };
});

route('GET', '/api/home', async ({ db }) => {
  const [featured, uttarakhand, pithoragarh, national, explainer, aapkiKalam, trending, latest, episodes] = await Promise.all([
    db.query(`SELECT ${LIST_COLS} FROM articles WHERE is_published AND is_featured ORDER BY published_at DESC LIMIT 5`),
    listArticles(db, { category: 'uttarakhand', limit: 7 }),
    listArticles(db, { category: 'pithoragarh', limit: 7 }),
    listArticles(db, { category: 'national', limit: 4 }),
    listArticles(db, { category: 'explainer', limit: 3 }),
    listArticles(db, { category: 'aapki-kalam', limit: 3 }),
    listArticles(db, { sort: 'views', limit: 5 }),
    listArticles(db, { limit: 6 }),
    db.query(`SELECT e.id, e.show_slug, e.slug, e.title_hi, e.title_en, e.description_hi, e.description_en, e.youtube_url,
                e.youtube_id, e.thumbnail_url, e.episode_date, e.episode_number
              FROM episodes e WHERE e.is_published ORDER BY e.episode_date DESC, e.id DESC LIMIT 8`),
  ]);
  let feat = featured;
  if (!feat.length) feat = latest.items.slice(0, 5);
  return {
    featured: feat,
    uttarakhand: uttarakhand.items,
    pithoragarh: pithoragarh.items,
    national: national.items,
    explainer: explainer.items,
    aapkiKalam: aapkiKalam.items,
    trending: trending.items,
    latest: latest.items,
    episodes,
  };
});

route('GET', '/api/articles', async ({ db, query }) => listArticles(db, query));

route('GET', '/api/articles/:slug', async ({ db, params }) => {
  const key = decodeURIComponent(params.slug);
  const byId = /^\d+$/.test(key);
  const rows = await db.query(
    `UPDATE articles SET views = views + 1 WHERE ${byId ? 'id = $1::int' : 'slug = $1'} AND is_published = true RETURNING *`,
    [key]
  );
  if (!rows.length) throw new HttpError(404, 'Article not found');
  const article = rows[0];
  const related = await db.query(
    `SELECT ${LIST_COLS} FROM articles WHERE is_published AND id <> $1 AND category = $2
     ORDER BY (district IS NOT DISTINCT FROM $3) DESC, published_at DESC LIMIT 4`,
    [article.id, article.category, article.district]
  );
  return { article, related };
});

route('GET', '/api/shows', async ({ db }) => {
  const shows = await db.query('SELECT * FROM shows ORDER BY sort_order ASC');
  const eps = await db.query(
    `SELECT id, show_slug, slug, title_hi, title_en, description_hi, description_en, youtube_url, youtube_id,
            thumbnail_url, episode_date, episode_number
     FROM episodes WHERE is_published ORDER BY episode_date DESC, id DESC`
  );
  return shows.map((s) => ({ ...s, episodes: eps.filter((e) => e.show_slug === s.slug).slice(0, 4), episode_count: eps.filter((e) => e.show_slug === s.slug).length }));
});

route('GET', '/api/shows/:slug', async ({ db, params }) => {
  const rows = await db.query('SELECT * FROM shows WHERE slug = $1', [params.slug]);
  if (!rows.length) throw new HttpError(404, 'Show not found');
  const episodes = await db.query(
    `SELECT id, show_slug, slug, title_hi, title_en, description_hi, description_en, youtube_url, youtube_id,
            thumbnail_url, episode_date, episode_number
     FROM episodes WHERE show_slug = $1 AND is_published ORDER BY episode_date DESC, id DESC`,
    [params.slug]
  );
  return { show: rows[0], episodes };
});

route('GET', '/api/episodes/:show/:slug', async ({ db, params }) => {
  const rows = await db.query(
    'SELECT * FROM episodes WHERE show_slug = $1 AND slug = $2 AND is_published',
    [params.show, decodeURIComponent(params.slug)]
  );
  if (!rows.length) throw new HttpError(404, 'Episode not found');
  const show = (await db.query('SELECT * FROM shows WHERE slug = $1', [params.show]))[0];
  const more = await db.query(
    `SELECT id, show_slug, slug, title_hi, title_en, youtube_id, youtube_url, thumbnail_url, episode_date, episode_number
     FROM episodes WHERE show_slug = $1 AND id <> $2 AND is_published ORDER BY episode_date DESC, id DESC LIMIT 6`,
    [params.show, rows[0].id]
  );
  return { episode: rows[0], show, more };
});

route('GET', '/api/ads', async ({ db }) => {
  const settings = await loadSettings(db);
  if (settings.adsEnabled === false) return [];
  const today = U.istToday();
  return db.query(
    `SELECT id, title_hi, title_en, image_url, link_url, ad_type, area, advertiser, phone, placement, sort_order
     FROM ads WHERE is_active = true AND (start_date = '' OR start_date <= $1) AND (end_date = '' OR end_date >= $1)
     ORDER BY sort_order ASC, id DESC LIMIT 50`,
    [today]
  );
});

// Click tracking + redirect for ads
route('GET', '/api/ads/:id/go', async ({ db, params }) => {
  if (!/^\d+$/.test(params.id)) throw new HttpError(404, 'Not found');
  const rows = await db.query('UPDATE ads SET clicks = clicks + 1 WHERE id = $1 RETURNING link_url, phone', [params.id]);
  if (!rows.length) throw new HttpError(404, 'Not found');
  let target = rows[0].link_url || (rows[0].phone ? `tel:${rows[0].phone.replace(/[^+\d]/g, '')}` : '/');
  if (!/^(https?:\/\/|tel:|\/)/.test(target)) target = '/';
  return { __raw: '', status: 302, headers: { Location: target, 'Cache-Control': 'no-store' } };
});

// Share page: Open Graph preview for WhatsApp/Facebook/X, then forwards readers to the article.
route('GET', '/api/share/:slug', async ({ db, params, req }) => {
  const key = decodeURIComponent(params.slug);
  const rows = await db.query(
    `SELECT slug, title_hi, title_en, summary_hi, summary_en, seo_title, seo_description, image_url, published_at
     FROM articles WHERE (slug = $1 OR id::text = $1) AND is_published = true`,
    [key]
  );
  const settings = await loadSettings(db);
  const host = req.headers['x-forwarded-host'] || req.headers.host || '';
  const base = (host ? `https://${host}` : settings.siteUrl || '').replace(/\/$/, '');
  if (!rows.length) return { __raw: '', status: 302, headers: { Location: '/' } };
  const a = rows[0];
  const title = a.seo_title || a.title_hi || a.title_en;
  const desc = a.seo_description || a.summary_hi || a.summary_en || settings.seoDescription;
  const img = a.image_url ? (a.image_url.startsWith('http') ? a.image_url : base + a.image_url) : `${base}/logo.png`;
  const url = `${base}/news/${encodeURIComponent(a.slug)}`;
  const e = U.escapeXml;
  const html = `<!DOCTYPE html><html lang="hi"><head><meta charset="utf-8"><title>${e(title)} | Soar Samachar</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="${e(desc)}">
<link rel="canonical" href="${e(url)}">
<meta property="og:type" content="article"><meta property="og:site_name" content="Soar Samachar">
<meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(desc)}">
<meta property="og:image" content="${e(img)}"><meta property="og:url" content="${e(url)}">
<meta property="article:published_time" content="${e(new Date(a.published_at).toISOString())}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${e(title)}">
<meta name="twitter:description" content="${e(desc)}"><meta name="twitter:image" content="${e(img)}">
<meta http-equiv="refresh" content="0;url=${e(url)}"></head>
<body><p><a href="${e(url)}">${e(title)}</a></p><script>location.replace(${JSON.stringify(url).replace(/</g, '\\u003c')})</script></body></html>`;
  return { __raw: html, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300' } };
});

// Recent quotes for the "Thought of the Day" page
route('GET', '/api/quotes', async ({ db }) => {
  return db.query("SELECT id, text_hi, text_en, author_hi, author_en, show_on FROM quotes WHERE is_active = true ORDER BY id DESC LIMIT 60");
});

route('GET', '/api/videos', async ({ db }) => {
  const settings = await loadSettings(db);
  const manual = await db.query('SELECT * FROM videos WHERE is_active ORDER BY sort_order ASC, created_at DESC LIMIT 24');
  const auto = await channelFeed(settings.youtubeChannelId);
  const seen = new Set(manual.map((v) => v.youtube_id));
  return [...manual, ...auto.filter((v) => !seen.has(v.youtube_id))].slice(0, 24);
});

route('GET', '/api/donors', async ({ db, query }) => {
  const where = ["status = 'approved'", 'is_active = true'];
  const params = [];
  if (query.group) {
    if (!C.BLOOD_GROUPS.includes(query.group)) throw bad('Invalid blood group');
    params.push(query.group);
    where.push(`blood_group = $${params.length}`);
  }
  if (query.district) {
    params.push(query.district);
    where.push(`district = $${params.length}`);
  }
  if (query.area) {
    params.push(`%${String(query.area).slice(0, 60)}%`);
    where.push(`area ILIKE $${params.length}`);
  }
  if (query.available === '1') where.push('available = true');
  const rows = await db.query(
    `SELECT * FROM donors WHERE ${where.join(' AND ')} ORDER BY available DESC, created_at DESC LIMIT 200`,
    params
  );
  return rows.map(publicDonor);
});

route('GET', '/api/donors/stats', async ({ db }) => {
  const rows = await db.query(
    `SELECT blood_group, count(*)::int AS n, count(*) FILTER (WHERE available)::int AS available
     FROM donors WHERE status = 'approved' AND is_active GROUP BY blood_group`
  );
  const out = {};
  for (const g of C.BLOOD_GROUPS) out[g] = { total: 0, available: 0 };
  for (const r of rows) out[r.blood_group] = { total: r.n, available: r.available };
  return out;
});

route('POST', '/api/donors', async ({ db, body }) => {
  if (body.website) return { ok: true, status: 'pending' }; // honeypot: silently drop bots
  const settings = await loadSettings(db);
  const { columns, extra } = validateSubmission(settings.donorForm, body || {}, (details) => bad('Please fix the highlighted fields', details));
  const dupe = await db.query('SELECT id FROM donors WHERE mobile = $1 AND blood_group = $2', [columns.mobile, columns.blood_group]);
  if (dupe.length) throw new HttpError(409, 'This mobile number is already registered for this blood group / यह मोबाइल नंबर इस ब्लड ग्रुप के लिए पहले से पंजीकृत है');
  const rows = await db.query(
    `INSERT INTO donors (full_name, blood_group, district, area, mobile, available, share_phone, consent, status, extra)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'pending',$9::jsonb) RETURNING id, status`,
    [columns.full_name, columns.blood_group, columns.district, columns.area, columns.mobile, columns.available, columns.share_phone, columns.consent, JSON.stringify(extra)]
  );
  return { ok: true, ...rows[0] };
}, 201);

route('GET', '/api/media/:id', async ({ db, params }) => {
  if (!/^\d+$/.test(params.id)) throw new HttpError(404, 'Not found');
  const rows = await db.query('SELECT mime, data FROM media WHERE id = $1', [params.id]);
  if (!rows.length) throw new HttpError(404, 'Not found');
  return {
    __raw: Buffer.from(rows[0].data, 'base64'),
    headers: { 'Content-Type': rows[0].mime, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' },
  };
});

route('GET', '/api/sitemap', async ({ db, req }) => {
  const settings = await loadSettings(db);
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const base = (settings.siteUrl || (host ? `https://${host}` : '')).replace(/\/$/, '');
  const urls = [
    ['/', 'hourly', '1.0'], ['/category/national', 'hourly', '0.9'], ['/uttarakhand', 'hourly', '0.9'],
    ['/pithoragarh', 'hourly', '0.9'], ['/category/aapki-kalam', 'daily', '0.7'], ['/category/explainer', 'daily', '0.7'],
    ['/soar-special', 'daily', '0.8'], ['/blood-donors', 'weekly', '0.8'], ['/about-us', 'monthly', '0.3'],
    ['/contact-us', 'monthly', '0.3'], ['/privacy-policy', 'yearly', '0.2'], ['/terms-conditions', 'yearly', '0.2'],
  ].map(([loc, freq, pr]) => ({ loc, freq, pr }));
  C.UTTARAKHAND_DISTRICTS.forEach((d) => urls.push({ loc: `/uttarakhand/${d}`, freq: 'daily', pr: '0.7' }));
  C.SHOWS.forEach((s) => urls.push({ loc: `/soar-special/${s}`, freq: 'weekly', pr: '0.7' }));
  const arts = await db.query('SELECT slug, updated_at FROM articles WHERE is_published ORDER BY published_at DESC LIMIT 5000');
  arts.forEach((a) => urls.push({ loc: `/news/${encodeURIComponent(a.slug)}`, lastmod: new Date(a.updated_at).toISOString(), freq: 'weekly', pr: '0.6' }));
  const eps = await db.query('SELECT show_slug, slug, updated_at FROM episodes WHERE is_published LIMIT 5000');
  eps.forEach((e) => urls.push({ loc: `/soar-special/${e.show_slug}/${encodeURIComponent(e.slug)}`, lastmod: new Date(e.updated_at).toISOString(), freq: 'monthly', pr: '0.6' }));
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${U.escapeXml(base + u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}<changefreq>${u.freq}</changefreq><priority>${u.pr}</priority></url>`)
    .join('\n')}\n</urlset>\n`;
  return { __raw: xml, headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=900' } };
});

// --- admin auth
route('POST', '/api/admin/login', async ({ db, body, req }) => {
  throttle(req.headers['x-forwarded-for'] || (req.socket && req.socket.remoteAddress) || 'local');
  const username = String(body.username || '').trim();
  const password = String(body.password || '');
  const all = await loadSettings(db, { includePrivate: true });
  if (!auth.checkCredentials(username, password, all.admin_credentials)) {
    throw new HttpError(401, 'Invalid username or password');
  }
  return { token: auth.issueToken(username), username, role: 'superadmin' };
});

route('GET', '/api/admin/me', async ({ user }) => ({ username: user.u, role: user.role }));

route('PUT', '/api/admin/password', async ({ db, body, user }) => {
  const all = await loadSettings(db, { includePrivate: true });
  if (!auth.checkCredentials(user.u, String(body.currentPassword || ''), all.admin_credentials)) {
    throw bad('Current password is incorrect');
  }
  const newUsername = String(body.newUsername || user.u).trim();
  const newPassword = String(body.newPassword || '');
  if (!/^[A-Za-z0-9_.@-]{3,60}$/.test(newUsername)) throw bad('Username must be 3–60 characters (letters, numbers, _ . @ -)');
  if (newPassword.length < 8) throw bad('New password must be at least 8 characters');
  if (newPassword.length > 200) throw bad('New password is too long');
  if (body.confirmPassword !== undefined && body.confirmPassword !== newPassword) throw bad('New passwords do not match');
  await saveSetting(db, 'admin_credentials', { username: newUsername, ...auth.hashPassword(newPassword), updated_at: new Date().toISOString() });
  return { ok: true, username: newUsername };
});

// Reset login back to the default username/password (requires the current password).
route('POST', '/api/admin/password/reset', async ({ db, body, user }) => {
  const all = await loadSettings(db, { includePrivate: true });
  if (!auth.checkCredentials(user.u, String(body.currentPassword || ''), all.admin_credentials)) {
    throw bad('Current password is incorrect');
  }
  await db.query("DELETE FROM settings WHERE key = 'admin_credentials'");
  return { ok: true, username: auth.DEFAULT_USERNAME };
});

route('GET', '/api/admin/account', async ({ db, user }) => {
  const all = await loadSettings(db, { includePrivate: true });
  const stored = all.admin_credentials;
  return {
    username: user.u,
    usingDefault: !stored || !stored.username || process.env.ADMIN_RESET_CREDENTIALS === '1',
    passwordUpdatedAt: (stored && stored.updated_at) || null,
  };
});

route('GET', '/api/admin/stats', async ({ db }) => {
  const q = async (sql) => (await db.query(sql))[0];
  const [a, b, e, v, qt, d, m] = await Promise.all([
    q(`SELECT count(*)::int AS total, count(*) FILTER (WHERE is_published)::int AS published,
         count(*) FILTER (WHERE is_featured)::int AS featured, coalesce(sum(views),0)::int AS views FROM articles`),
    q('SELECT count(*)::int AS total, count(*) FILTER (WHERE is_active)::int AS active FROM breaking_news'),
    q('SELECT count(*)::int AS total FROM episodes'),
    q('SELECT count(*)::int AS total FROM videos'),
    q('SELECT count(*)::int AS total FROM quotes'),
    q(`SELECT count(*)::int AS total, count(*) FILTER (WHERE status='pending')::int AS pending,
         count(*) FILTER (WHERE status='approved')::int AS approved FROM donors`),
    q('SELECT count(*)::int AS total, coalesce(sum(size),0)::bigint AS bytes FROM media'),
  ]);
  const ads = await q('SELECT count(*)::int AS total, count(*) FILTER (WHERE is_active)::int AS active, coalesce(sum(clicks),0)::int AS clicks FROM ads');
  const byCategory = await db.query('SELECT category, count(*)::int AS n FROM articles GROUP BY category');
  const byDistrict = await db.query('SELECT district, count(*)::int AS n FROM articles WHERE district IS NOT NULL GROUP BY district');
  return { articles: a, breaking: b, episodes: e, videos: v, quotes: qt, donors: d, media: { total: m.total, bytes: Number(m.bytes) }, ads, byCategory, byDistrict };
});

route('GET', '/api/admin/settings', async ({ db }) => loadSettings(db));
route('PUT', '/api/admin/settings', async ({ db, body }) => {
  const clean = sanitizeSettings(body);
  if (clean.weatherDistrict && !C.ALL_DISTRICTS.includes(clean.weatherDistrict)) throw bad('Invalid weather district');
  for (const [k, v] of Object.entries(clean)) await saveSetting(db, k, v);
  return loadSettings(db);
});

route('POST', '/api/admin/upload', async ({ db, body }) => saveUpload(db, body), 201);

route('GET', '/api/admin/backup', async ({ db }) => {
  const tables = ['settings', 'articles', 'breaking_news', 'shows', 'episodes', 'videos', 'quotes', 'donors', 'ads'];
  const out = { exported_at: new Date().toISOString(), tables: {} };
  for (const t of tables) {
    let rows = await db.query(`SELECT * FROM ${t}`);
    if (t === 'settings') rows = rows.filter((r) => !PRIVATE_KEYS.has(r.key));
    out.tables[t] = rows;
  }
  out.tables.media = await db.query('SELECT id, mime, size, original_name, created_at FROM media');
  return out;
});

// admin list endpoints with filters
route('GET', '/api/admin/articles', async ({ db, query }) => {
  const where = [];
  const params = [];
  if (query.category) { params.push(query.category); where.push(`category = $${params.length}`); }
  if (query.district) { params.push(query.district); where.push(`district = $${params.length}`); }
  if (query.status === 'published') where.push('is_published = true');
  if (query.status === 'draft') where.push('is_published = false');
  if (query.q) {
    params.push(`%${String(query.q).slice(0, 100)}%`);
    where.push(`(title_hi ILIKE $${params.length} OR title_en ILIKE $${params.length} OR author_hi ILIKE $${params.length} OR author_en ILIKE $${params.length})`);
  }
  return db.query(
    `SELECT * FROM articles ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY published_at DESC, id DESC LIMIT 500`,
    params
  );
});

route('GET', '/api/admin/donors', async ({ db, query }) => {
  const where = [];
  const params = [];
  if (query.group) { params.push(query.group); where.push(`blood_group = $${params.length}`); }
  if (query.district) { params.push(query.district); where.push(`district = $${params.length}`); }
  if (query.status) { params.push(query.status); where.push(`status = $${params.length}`); }
  if (query.q) {
    params.push(`%${String(query.q).slice(0, 60)}%`);
    where.push(`(full_name ILIKE $${params.length} OR area ILIKE $${params.length} OR mobile ILIKE $${params.length})`);
  }
  return db.query(`SELECT * FROM donors ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY created_at DESC LIMIT 1000`, params);
});

// generic admin CRUD for every resource
for (const name of Object.keys(RESOURCES)) {
  const cfg = RESOURCES[name];
  if (name !== 'articles' && name !== 'donors') {
    route('GET', `/api/admin/${name}`, async ({ db }) => db.query(`SELECT * FROM ${cfg.table} ORDER BY ${cfg.order} LIMIT 1000`));
  }
  route('GET', `/api/admin/${name}/:id`, async ({ db, params }) => getRow(db, name, params.id));
  if (!cfg.noCreate) {
    route('POST', `/api/admin/${name}`, async ({ db, body }) => createRow(db, name, body), 201);
  }
  route('PUT', `/api/admin/${name}/:id`, async ({ db, params, body }) => updateRow(db, name, params.id, body));
  if (!cfg.noDelete) {
    route('DELETE', `/api/admin/${name}/:id`, async ({ db, params }) => deleteRow(db, name, params.id));
  }
}


// ---------------------------------------------------------------- main handler
async function handler(req, res) {
  const rawUrl = req.originalUrl || req.url || '/';
  const url = new URL(rawUrl, 'http://localhost');
  let pathname = url.pathname.replace(/\/+$/, '') || '/';
  if (pathname === '/sitemap.xml') pathname = '/api/sitemap';
  const method = (req.method || 'GET').toUpperCase();

  if (method === 'OPTIONS') return send(res, 204, '');

  const candidates = routes.filter((r) => r.re.test(pathname));
  const match = candidates.find((r) => r.method === method);
  if (!match) {
    return send(res, candidates.length ? 405 : 404, { error: candidates.length ? 'Method not allowed' : 'Not found' });
  }
  try {
    const user = match.admin ? requireAdmin(req) : null;
    const values = match.re.exec(pathname).slice(1);
    const params = Object.fromEntries(match.keys.map((k, i) => [k, values[i]]));
    const query = Object.fromEntries(url.searchParams.entries());
    const body = ['POST', 'PUT', 'PATCH'].includes(method) ? await readBody(req) : {};
    await ensureSchema();
    const db = getDb();
    const result = await match.handler({ db, req, params, query, body, user });
    if (result && result.__raw !== undefined) return send(res, result.status || 200, result.__raw, result.headers);
    const headers = { 'Cache-Control': 'no-store' };
    if (method === 'GET' && !match.admin && pathname !== '/api/health') {
      headers['Cache-Control'] = 'public, max-age=0, s-maxage=30, stale-while-revalidate=60';
    }
    return send(res, match.status || 200, result, headers);
  } catch (err) {
    const status = err.status || 500;
    if (status >= 500) console.error('[api]', method, pathname, err);
    return send(res, status, { error: status >= 500 && !err.status ? 'Server error' : err.message, details: err.details });
  }
}

module.exports = { handler, HttpError, RESOURCES, routes };

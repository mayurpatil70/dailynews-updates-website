// Single request handler for every /api/* route. Works as a Vercel function and under Express.
const crypto = require('crypto');
const { getDb } = require('./db');
const { ensureSchema } = require('./schema');
const auth = require('./auth');
const { DEFAULT_SETTINGS, PRIVATE_KEYS, sanitizeSettings } = require('./settings');
const C = require('./constants');
const U = require('./util');
const { validateSubmission } = require('./donorForm');
const { mediaError } = require('./content');
const seo = require('./seo');

class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}
const bad = (msg, details) => new HttpError(400, msg, details);

/** Links admins may enter: https?://, tel:, or a site path. "//host" and "/\\host" (protocol-relative → open redirect) are refused. */
const LINK_RE = /^(https?:\/\/[^\s"'<>]+|tel:\+?[\d\s-]{6,20}|\/(?![/\\])[^\s"'<>]*)$/i;
const PAGE_LINK_RE = /^(https?:\/\/[^\s"'<>]+|\/(?![/\\])[^\s"'<>]*)$/i;
const credsOf = (all) => (process.env.ADMIN_RESET_CREDENTIALS === '1' ? null : all.admin_credentials);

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
  if (res.headOnly) {
    if (!headers['Content-Type'] && !Buffer.isBuffer(payload) && typeof payload !== 'string') res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end();
    return;
  }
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

/** A token stays valid only while the password it was issued under is unchanged. */
async function checkTokenVersion(db, payload) {
  const rows = await db.query("SELECT value FROM settings WHERE key = 'admin_credentials'");
  const stored = process.env.ADMIN_RESET_CREDENTIALS === '1' ? null : rows[0] && rows[0].value;
  if (payload.cv !== auth.credentialVersion(stored)) throw new HttpError(401, 'Your session ended because the password was changed. Please log in again.');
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
      for (const k of ['content_hi', 'content_en']) {
        const err = k in data ? mediaError(data[k]) : null;
        if (err) throw bad(err, { [k]: err });
      }
      if (data.seo_title && data.seo_title.length > 120) throw bad('SEO title must be 120 characters or fewer', { seo_title: 'Max 120 characters' });
      if (data.seo_description && data.seo_description.length > 320) throw bad('Meta description must be 320 characters or fewer', { seo_description: 'Max 320 characters' });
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
      if (data.link_url && !PAGE_LINK_RE.test(data.link_url)) throw bad('Link must start with https:// or / (a page on this site)', { link_url: 'Use https://… or /page' });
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
    order: 'sort_order ASC',
    fields: {
      slug: 'text', name_hi: 'text', name_en: 'text', tagline_hi: 'text', tagline_en: 'text', description_hi: 'long',
      description_en: 'long', image_url: 'image', youtube_playlist_url: 'text', sort_order: 'int',
    },
    async prepare(db, data, existing) {
      const merged = { ...(existing || {}), ...data };
      if (!String(merged.name_en || '').trim()) throw bad('Show name (English) is required', { name_en: 'Required' });
      if (!String(merged.name_hi || '').trim()) throw bad('Show name (Hindi) is required', { name_hi: 'Required' });
      if (data.youtube_playlist_url && !/^https:\/\/(www\.|m\.)?youtube\.com\//i.test(data.youtube_playlist_url)) {
        throw bad('Playlist link must be a https://www.youtube.com/… link', { youtube_playlist_url: 'Use a YouTube link' });
      }
      if (existing) {
        delete data.slug; // the page address of an existing show stays the same (episodes link to it)
      } else {
        data.slug = await uniqueSlug(db, 'shows', U.slugify(data.slug || merged.name_en || merged.name_hi));
      }
      if ('sort_order' in data && data.sort_order === null) data.sort_order = 0;
      return data;
    },
    async beforeDelete(db, slug) {
      const rows = await db.query('SELECT count(*)::int AS n FROM episodes WHERE show_slug = $1', [slug]);
      if (rows[0].n) throw new HttpError(409, `This show still has ${rows[0].n} episode(s). Delete them or move them to another show first.`);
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
      const show = await db.query('SELECT 1 FROM shows WHERE slug = $1', [merged.show_slug || '']);
      if (!show.length) throw bad('Please choose a valid Soar Special show', { show_slug: 'Choose a show' });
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
      advertiser: 'text', phone: 'text', whatsapp: 'text', placement: 'text', top_slider: 'bool',
      start_date: 'date', end_date: 'date', is_active: 'bool', sort_order: 'int',
    },
    async prepare(db, data, existing) {
      const merged = { ...(existing || {}), ...data };
      if (!merged.image_url) throw bad('Please upload the advertisement image', { image_url: 'Please upload an image' });
      if (!['area', 'paid'].includes(merged.ad_type || 'paid')) throw bad('Ad type must be area or paid');
      if (!['popup', 'banner', 'both', 'none'].includes(merged.placement || 'both')) throw bad('Placement must be popup, banner, both or none');
      if (merged.placement === 'none' && !merged.top_slider) throw bad('Choose where to show this ad (top slider, banner slots or popup)', { placement: 'Pick at least one place' });
      if (data.link_url && !LINK_RE.test(data.link_url)) throw bad('Link must start with https://, tel: or / (a page on this site)', { link_url: 'Use https://…, tel:… or /page' });
      for (const k of ['phone', 'whatsapp']) {
        if (data[k] && !/^\+?[\d\s-]{10,16}$/.test(data[k])) throw bad('Enter a valid phone number', { [k]: 'Enter a valid phone number' });
      }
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
  messages: {
    table: 'messages',
    noCreate: true,
    order: 'created_at DESC',
    fields: { status: 'text' },
    async prepare(db, data) {
      if (data.status && !['new', 'read', 'replied', 'spam'].includes(data.status)) throw bad('Invalid status');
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
  if (q.category === 'paryatan') add('category = ANY(?::text[])', C.TOURISM);
  else if (q.category && q.category !== 'all') add('category = ?', q.category);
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

// ---------------------------------------------------------------- rate limits (per instance, in memory)
const buckets = new Map();
function limit(bucket, key, max, windowMs, message) {
  const now = Date.now();
  const id = `${bucket}:${key}`;
  const rec = buckets.get(id) || { n: 0, at: now };
  if (now - rec.at > windowMs) {
    rec.n = 0;
    rec.at = now;
  }
  rec.n += 1;
  buckets.set(id, rec);
  if (buckets.size > 20000) buckets.clear();
  if (rec.n > max) throw new HttpError(429, message);
}
/**
 * Visitor IP for rate limits. X-Forwarded-For can be typed by anyone, so it is only trusted behind a proxy that sets it:
 * Vercel (x-real-ip / x-forwarded-for are overwritten there) or TRUST_PROXY=1 when self-hosting behind nginx etc.
 */
const clientIp = (req) => {
  const h = req.headers || {};
  if (process.env.VERCEL || process.env.TRUST_PROXY === '1') {
    const v = h['x-real-ip'] || String(h['x-forwarded-for'] || '').split(',')[0];
    if (v && String(v).trim()) return String(v).trim();
  }
  return String((req.socket && req.socket.remoteAddress) || 'local');
};
function throttle(ip) {
  limit('login', ip, 20, 10 * 60 * 1000, 'Too many login attempts. Try again in a few minutes.');
}

// ---------------------------------------------------------------- public form spam protection
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i;
/** Honeypot field + minimum fill time + per-IP limit. Returns true when the submission should be silently dropped. */
function looksLikeSpam(req, body, bucket) {
  limit(bucket, clientIp(req), 5, 10 * 60 * 1000, 'Too many submissions. Please try again after some time. / कृपया कुछ समय बाद पुनः प्रयास करें।');
  if (body.website) return true; // honeypot: humans never see this field
  const elapsed = Number(body.elapsed);
  if (Number.isFinite(elapsed) && elapsed >= 0 && elapsed < 2500) return true; // filled faster than a human can type
  return false;
}

function validateMessage(body) {
  const errors = {};
  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim();
  const phone = U.normalizeMobile(body.phone || '');
  const message = String(body.message || '').trim();
  if (name.length < 2 || name.length > 80) errors.name = 'Name must be 2–80 characters';
  if (email && !EMAIL_RE.test(email)) errors.email = 'Enter a valid email address';
  if (phone && !/^[6-9]\d{9}$/.test(phone)) errors.phone = 'Enter a valid 10-digit Indian mobile number';
  if (!email && !phone) errors.email = 'Give an email address or a mobile number';
  if (message.length < 10) errors.message = 'Message must be at least 10 characters';
  if (message.length > 3000) errors.message = 'Message is too long (max 3000 characters)';
  if ((message.match(/https?:\/\//g) || []).length > 3) errors.message = 'Too many links in the message';
  if (Object.keys(errors).length) throw bad('Please fix the highlighted fields', errors);
  return { name, email, phone, message, subject: String(body.subject || '').trim().slice(0, 150) };
}

// ---------------------------------------------------------------- analytics (aggregated, anonymous)
function deviceOf(ua) {
  if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua)) return 'tablet';
  if (/Mobi|Android|iPhone|iPod|Opera Mini|IEMobile/i.test(ua)) return 'mobile';
  return 'desktop';
}
function referrerOf(ref, host) {
  if (!ref) return 'direct';
  try {
    const h = new URL(ref).hostname.replace(/^www\.|^m\.|^l\.|^lm\./, '');
    if (!h || h === String(host || '').replace(/^www\./, '').split(':')[0]) return null; // internal navigation
    if (/facebook|fb\.com/.test(h)) return 'facebook';
    if (/whatsapp/.test(h)) return 'whatsapp';
    if (/youtube|youtu\.be/.test(h)) return 'youtube';
    if (/google\./.test(h)) return 'google';
    if (/bing\.com/.test(h)) return 'bing';
    if (/instagram/.test(h)) return 'instagram';
    if (/t\.co$|twitter|x\.com/.test(h)) return 'x / twitter';
    if (/chatgpt|openai|perplexity|claude|gemini|copilot/.test(h)) return 'ai assistant';
    return h.slice(0, 80);
  } catch (e) {
    return 'direct';
  }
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
  const [pithoragarh, uttarakhand, health, aapkiKalam, sanskriti, mandir, paryatanSthal, latest, episodes] = await Promise.all([
    listArticles(db, { category: 'pithoragarh', limit: 7 }),
    listArticles(db, { category: 'uttarakhand', limit: 7 }),
    listArticles(db, { category: 'health', limit: 4 }),
    listArticles(db, { category: 'aapki-kalam', limit: 4 }),
    listArticles(db, { category: 'sanskriti', limit: 4 }),
    listArticles(db, { category: 'mandir', limit: 4 }),
    listArticles(db, { category: 'paryatan-sthal', limit: 4 }),
    listArticles(db, { limit: 6 }),
    db.query(`SELECT e.id, e.show_slug, e.slug, e.title_hi, e.title_en, e.description_hi, e.description_en, e.youtube_url,
                e.youtube_id, e.thumbnail_url, e.episode_date, e.episode_number
              FROM episodes e WHERE e.is_published ORDER BY e.episode_date DESC, e.id DESC LIMIT 8`),
  ]);
  return {
    latest: latest.items,
    pithoragarh: pithoragarh.items,
    uttarakhand: uttarakhand.items,
    health: health.items,
    aapkiKalam: aapkiKalam.items,
    sanskriti: sanskriti.items,
    mandir: mandir.items,
    paryatanSthal: paryatanSthal.items,
    episodes,
  };
});

route('GET', '/api/articles', async ({ db, query }) => listArticles(db, query));

route('GET', '/api/articles/:slug', async ({ db, params, req }) => {
  const key = decodeURIComponent(params.slug);
  const byId = /^\d+$/.test(key);
  const inc = String(req.method).toUpperCase() === 'HEAD' ? 0 : 1;
  const rows = await db.query(
    `UPDATE articles SET views = views + ${inc} WHERE ${byId ? 'id = $1::int' : 'slug = $1'} AND is_published = true RETURNING *`,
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
    `SELECT id, title_hi, title_en, image_url, link_url, ad_type, area, advertiser, phone, whatsapp, placement, top_slider, sort_order
     FROM ads WHERE is_active = true AND (start_date = '' OR start_date <= $1) AND (end_date = '' OR end_date >= $1)
     ORDER BY sort_order ASC, id DESC LIMIT 50`,
    [today]
  );
});

// Click tracking + redirect for ads
route('GET', '/api/ads/:id/go', async ({ db, params, req }) => {
  if (!/^\d+$/.test(params.id)) throw new HttpError(404, 'Not found');
  const count = String(req.method).toUpperCase() !== 'HEAD' && !seo.isBot(req.headers['user-agent']);
  const rows = await db.query(`UPDATE ads SET clicks = clicks + ${count ? 1 : 0} WHERE id = $1 RETURNING link_url, phone`, [params.id]);
  if (!rows.length) throw new HttpError(404, 'Not found');
  let target = rows[0].link_url || (rows[0].phone ? `tel:${rows[0].phone.replace(/[^+\d]/g, '')}` : '/');
  if (!LINK_RE.test(target)) target = '/';
  return { __raw: '', status: 302, headers: { Location: target, 'Cache-Control': 'no-store' } };
});

// Counts a Call / WhatsApp tap on an advertisement (the reader's phone opens the dialer or WhatsApp directly).
route('POST', '/api/ads/:id/click', async ({ db, params, req }) => {
  if (!/^\d+$/.test(params.id)) throw new HttpError(404, 'Not found');
  limit('adclick', `${clientIp(req)}:${params.id}`, 10, 10 * 60 * 1000, 'Too many requests');
  await db.query('UPDATE ads SET clicks = clicks + 1 WHERE id = $1 AND is_active', [params.id]);
  return { ok: true };
});

// Share page: Open Graph preview for WhatsApp/Facebook/X, then forwards readers to the article.
route('GET', '/api/share/:slug', async ({ db, params, req }) => {
  const settings = await loadSettings(db);
  const out = await seo.prerender(db, settings, req, `/news/${params.slug}`, { redirect: true });
  if (out.status === 404) return { __raw: '', status: 302, headers: { Location: '/' } };
  return out;
});

// Server-rendered page for link-preview bots and AI crawlers (vercel.json / server.js route them here).
route('GET', '/api/og', async ({ db, query, req }) => {
  const settings = await loadSettings(db);
  return seo.prerender(db, settings, req, query.path || '/');
});

route('GET', '/api/robots', async ({ db, req }) => seo.robots(await loadSettings(db), req));
route('GET', '/api/news-sitemap', async ({ db, req }) => seo.newsSitemap(db, await loadSettings(db), req));
route('GET', '/api/llms', async ({ db, req }) => seo.llmsTxt(db, await loadSettings(db), req));
route('GET', '/api/ard', async ({ db, req }) => seo.ardJson(db, await loadSettings(db), req));

// Contact / advertise-with-us form → admin "Messages" (validated + spam protected)
route('POST', '/api/contact', async ({ db, body, req }) => {
  if (looksLikeSpam(req, body || {}, 'contact')) return { ok: true };
  const m = validateMessage(body || {});
  const kind = body.kind === 'advertise' ? 'advertise' : 'contact';
  const rows = await db.query(
    'INSERT INTO messages (kind, name, email, phone, subject, message) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id',
    [kind, m.name, m.email, m.phone, m.subject, m.message]
  );
  return { ok: true, id: rows[0].id };
}, 201);

// Anonymous page-view beacon (no cookies, no IP stored): aggregated per day + path, device and source.
route('POST', '/api/track', async ({ db, body, req }) => {
  const ua = String(req.headers['user-agent'] || '');
  if (!ua || seo.isBot(ua) || /bot|crawl|spider|slurp|headless|lighthouse/i.test(ua)) return { ok: true, skipped: true };
  limit('track', clientIp(req), 120, 60 * 1000, 'Too many requests');
  const path = String(body.p || '').split(/[?#]/)[0].slice(0, 200);
  if (!/^\/[\w\-./%\u0900-\u097F]*$/.test(path) || path.startsWith('/admin') || path.startsWith('/api')) return { ok: true, skipped: true };
  const day = U.istToday();
  const isNew = body.v === 1 || body.v === true ? 1 : 0;
  await db.query(
    `INSERT INTO analytics_daily (day, path, views, visitors) VALUES ($1, $2, 1, $3)
     ON CONFLICT (day, path) DO UPDATE SET views = analytics_daily.views + 1, visitors = analytics_daily.visitors + EXCLUDED.visitors`,
    [day, path, isNew]
  );
  const dims = [['device', deviceOf(ua)]];
  const ref = referrerOf(String(body.r || ''), req.headers['x-forwarded-host'] || req.headers.host);
  if (ref) dims.push(['source', ref]);
  if (isNew) dims.push(['visitors', 'unique']);
  for (const [dim, value] of dims) {
    await db.query(
      `INSERT INTO analytics_dims (day, dim, value, n) VALUES ($1, $2, $3, 1)
       ON CONFLICT (day, dim, value) DO UPDATE SET n = analytics_dims.n + 1`,
      [day, dim, value]
    );
  }
  return { ok: true };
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

route('POST', '/api/donors', async ({ db, body, req }) => {
  limit('donor', clientIp(req), 10, 10 * 60 * 1000, 'Too many registrations from this device. Please try again later. / कृपया कुछ समय बाद पुनः प्रयास करें।');
  if (body.website) return { ok: true, status: 'pending' }; // honeypot: silently drop bots
  if (Number.isFinite(Number(body.elapsed)) && Number(body.elapsed) >= 0 && Number(body.elapsed) < 2500) return { ok: true, status: 'pending' }; // too fast for a human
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

route('GET', '/api/sitemap', async ({ db, req }) => seo.sitemap(db, await loadSettings(db), req));

// --- admin auth
route('POST', '/api/admin/login', async ({ db, body, req }) => {
  throttle(clientIp(req));
  const username = String(body.username || '').trim();
  const password = String(body.password || '');
  const all = await loadSettings(db, { includePrivate: true });
  if (!auth.checkCredentials(username, password, all.admin_credentials)) {
    throw new HttpError(401, 'Invalid username or password');
  }
  const stored = credsOf(all);
  return { token: auth.issueToken(username, stored), username, role: 'superadmin', usingDefaultPassword: auth.usingDefaultPassword(all.admin_credentials) };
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
  const creds = { username: newUsername, ...auth.hashPassword(newPassword), updated_at: new Date().toISOString() };
  await saveSetting(db, 'admin_credentials', creds);
  // other devices are logged out; this one gets a fresh token
  return { ok: true, username: newUsername, token: auth.issueToken(newUsername, credsOf({ admin_credentials: creds })) };
});

// Reset login back to the default username/password (requires the current password).
route('POST', '/api/admin/password/reset', async ({ db, body, user }) => {
  const all = await loadSettings(db, { includePrivate: true });
  if (!auth.checkCredentials(user.u, String(body.currentPassword || ''), all.admin_credentials)) {
    throw bad('Current password is incorrect');
  }
  await db.query("DELETE FROM settings WHERE key = 'admin_credentials'");
  return { ok: true, username: auth.DEFAULT_USERNAME, token: auth.issueToken(auth.DEFAULT_USERNAME, null) };
});

route('GET', '/api/admin/account', async ({ db, user }) => {
  const all = await loadSettings(db, { includePrivate: true });
  const stored = all.admin_credentials;
  return {
    username: user.u,
    usingDefault: !stored || !stored.username || process.env.ADMIN_RESET_CREDENTIALS === '1',
    usingDefaultPassword: auth.usingDefaultPassword(stored),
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
  const messages = await q("SELECT count(*)::int AS total, count(*) FILTER (WHERE status = 'new')::int AS unread FROM messages");
  const traffic = await q(`SELECT coalesce(sum(views) FILTER (WHERE day = $1::date),0)::int AS today,
      coalesce(sum(visitors) FILTER (WHERE day = $1::date),0)::int AS visitors_today,
      coalesce(sum(views) FILTER (WHERE day > $1::date - 7),0)::int AS week FROM analytics_daily WHERE day > $1::date - 30`.replace(/\$1/g, `'${U.istToday()}'`));
  const byCategory = await db.query('SELECT category, count(*)::int AS n FROM articles GROUP BY category');
  const byDistrict = await db.query('SELECT district, count(*)::int AS n FROM articles WHERE district IS NOT NULL GROUP BY district');
  return { articles: a, breaking: b, episodes: e, videos: v, quotes: qt, donors: d, media: { total: m.total, bytes: Number(m.bytes) }, ads, messages, traffic, byCategory, byDistrict };
});

route('GET', '/api/admin/settings', async ({ db }) => loadSettings(db));
route('PUT', '/api/admin/settings', async ({ db, body }) => {
  let clean;
  try {
    clean = sanitizeSettings(body);
  } catch (err) {
    throw bad(err.message, err.field ? { [err.field]: err.message } : undefined);
  }
  if (clean.weatherDistrict && !C.ALL_DISTRICTS.includes(clean.weatherDistrict)) throw bad('Invalid weather district');
  for (const [k, v] of Object.entries(clean)) await saveSetting(db, k, v);
  return loadSettings(db);
});

route('POST', '/api/admin/upload', async ({ db, body }) => saveUpload(db, body), 201);

route('GET', '/api/admin/analytics', async ({ db, query }) => {
  const days = Math.min(Math.max(parseInt(query.days, 10) || 30, 1), 365);
  const today = U.istToday();
  const since = new Date(new Date(`${today}T00:00:00Z`).getTime() - (days - 1) * 86400000).toISOString().slice(0, 10);
  const [daily, pages, dims, articles, ads, totals] = await Promise.all([
    db.query(`SELECT to_char(day, 'YYYY-MM-DD') AS day, sum(views)::int AS views, sum(visitors)::int AS visitors
              FROM analytics_daily WHERE day >= $1::date GROUP BY day ORDER BY day`, [since]),
    db.query(`SELECT path, sum(views)::int AS views, sum(visitors)::int AS visitors FROM analytics_daily
              WHERE day >= $1::date GROUP BY path ORDER BY views DESC LIMIT 25`, [since]),
    db.query(`SELECT dim, value, sum(n)::int AS n FROM analytics_dims WHERE day >= $1::date AND dim IN ('device', 'source')
              GROUP BY dim, value ORDER BY n DESC`, [since]),
    db.query(`SELECT id, slug, title_hi, title_en, category, views, published_at FROM articles ORDER BY views DESC LIMIT 10`),
    db.query(`SELECT id, title_hi, title_en, advertiser, clicks, is_active FROM ads ORDER BY clicks DESC LIMIT 10`),
    db.query(`SELECT coalesce(sum(views),0)::int AS views, coalesce(sum(visitors),0)::int AS visitors FROM analytics_daily WHERE day >= $1::date`, [since]),
  ]);
  const byDay = new Map(daily.map((d) => [d.day, d]));
  const series = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(new Date(`${since}T00:00:00Z`).getTime() + i * 86400000).toISOString().slice(0, 10);
    series.push(byDay.get(d) || { day: d, views: 0, visitors: 0 });
  }
  return {
    days, since, today, totals: totals[0], series, pages,
    devices: dims.filter((d) => d.dim === 'device'), sources: dims.filter((d) => d.dim === 'source').slice(0, 15),
    articles, ads,
  };
});

route('GET', '/api/admin/backup', async ({ db }) => {
  const tables = ['settings', 'articles', 'breaking_news', 'shows', 'episodes', 'videos', 'quotes', 'donors', 'ads', 'messages', 'analytics_daily'];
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
  // the list leaves out the story text (it can be large); the editor loads the full row when a story is opened
  return db.query(
    `SELECT ${LIST_COLS}, is_published, seo_title, seo_description, created_at FROM articles
     ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY published_at DESC, id DESC LIMIT 3000`,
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
    route('DELETE', `/api/admin/${name}/:id`, async ({ db, params }) => {
      if (cfg.beforeDelete) await cfg.beforeDelete(db, params.id);
      return deleteRow(db, name, params.id);
    });
  }
}


// ---------------------------------------------------------------- main handler
async function handler(req, res) {
  const rawUrl = req.originalUrl || req.url || '/';
  const url = new URL(rawUrl, 'http://localhost');
  let pathname = url.pathname.replace(/\/+$/, '') || '/';
  const ALIASES = { '/sitemap.xml': '/api/sitemap', '/news-sitemap.xml': '/api/news-sitemap', '/robots.txt': '/api/robots', '/llms.txt': '/api/llms', '/.well-known/ard.json': '/api/ard' };
  if (ALIASES[pathname]) pathname = ALIASES[pathname];
  // Bot pre-render rewrite (vercel.json): the function may see either the original page URL or /api?og=<path>.
  if (pathname === '/api' && url.searchParams.has('og')) {
    url.searchParams.set('path', url.searchParams.get('og'));
    pathname = '/api/og';
  } else if (!pathname.startsWith('/api')) {
    url.searchParams.set('path', pathname);
    pathname = '/api/og';
  }
  let method = (req.method || 'GET').toUpperCase();
  if (method === 'HEAD') {
    // link checkers and crawlers: same headers as GET, no body
    method = 'GET';
    res.headOnly = true;
  }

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
    if (user) await checkTokenVersion(db, user);
    const result = await match.handler({ db, req, params, query, body, user });
    if (result && result.__raw !== undefined) return send(res, result.status || 200, result.__raw, result.headers);
    const headers = { 'Cache-Control': 'no-store' };
    if (method === 'GET' && !match.admin && pathname !== '/api/health') {
      // Revalidate on every request (cheap 304s via ETag) so an admin's "Save" shows on the site immediately.
      // The browser still renders instantly from its own cache (src/api/cache.js) while this refreshes.
      headers['Cache-Control'] = 'no-cache';
      const json = JSON.stringify(result);
      const etag = `W/"${crypto.createHash('sha1').update(json).digest('base64url')}"`;
      headers.ETag = etag;
      headers['Content-Type'] = 'application/json; charset=utf-8';
      if ((req.headers['if-none-match'] || '') === etag) return send(res, 304, '', headers);
      return send(res, match.status || 200, json, headers);
    }
    return send(res, match.status || 200, result, headers);
  } catch (err) {
    const status = err.status || 500;
    if (status >= 500) console.error('[api]', method, pathname, err);
    return send(res, status, { error: status >= 500 && !err.status ? 'Server error' : err.message, details: err.details });
  }
}

module.exports = { handler, HttpError, RESOURCES, routes };

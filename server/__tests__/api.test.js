// Integration tests: real HTTP requests → router → Postgres. Requires a local Postgres (TEST_DATABASE_ADMIN_URL).
const test = require('node:test');
const assert = require('node:assert');
const { Client } = require('pg');

const ADMIN_URL = process.env.TEST_DATABASE_ADMIN_URL || 'postgres://postgres:postgres@localhost:5432/postgres';
const DB_NAME = `soar_ci_${process.pid}`;
const USERNAME = 'soarsamachar';
const PASSWORD = 'Soarsamacharbypiyush2003';
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP4z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==';

let request;
let token;
let server;

test.before(async () => {
  const c = new Client({ connectionString: ADMIN_URL });
  await c.connect();
  await c.query(`DROP DATABASE IF EXISTS ${DB_NAME}`);
  await c.query(`CREATE DATABASE ${DB_NAME}`);
  await c.end();
  process.env.DATABASE_URL = ADMIN_URL.replace(/\/[^/]*$/, `/${DB_NAME}`);
  delete process.env.ADMIN_USERNAME;
  delete process.env.ADMIN_PASSWORD;
  const { createApp } = require('../../server');
  server = createApp().listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  request = async (method, url, body, auth = true) => {
    const res = await fetch(base + url, {
      method,
      headers: { 'Content-Type': 'application/json', ...(auth && token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let json;
    try { json = JSON.parse(text); } catch (e) { json = text; }
    return { status: res.status, body: json, headers: res.headers };
  };
});

test.after(async () => {
  server.close();
  await require('../db').resetDb();
  const c = new Client({ connectionString: ADMIN_URL });
  await c.connect();
  await c.query(`DROP DATABASE IF EXISTS ${DB_NAME} WITH (FORCE)`);
  await c.end();
});

const story = async (extra = {}) => {
  const r = await request('POST', '/api/admin/articles', { title_en: `Story ${Math.random().toString(36).slice(2, 8)}`, title_hi: 'खबर', category: 'pithoragarh', content_hi: 'पहला पैरा।\n\nदूसरा पैरा।', ...extra });
  assert.strictEqual(r.status, 201, JSON.stringify(r.body));
  return r.body;
};

test('health + clean start (no demo stories, no stock images)', async () => {
  assert.strictEqual((await request('GET', '/api/health')).body.status, 'ok');
  const home = (await request('GET', '/api/home')).body;
  for (const k of ['latest', 'pithoragarh', 'uttarakhand', 'health', 'aapkiKalam', 'sanskriti', 'episodes']) {
    assert.ok(Array.isArray(home[k]), k);
    assert.strictEqual(home[k].length, 0, `${k} starts empty`);
  }
  const boot = (await request('GET', '/api/bootstrap')).body;
  assert.strictEqual(boot.shows.length, 4);
  assert.ok(boot.shows.every((x) => x.image_url === ''), 'no stock show images');
  assert.ok(boot.quote);
  assert.strictEqual(boot.breaking.length, 0);
  assert.strictEqual(boot.settings.registrationNumber, 'UDYAM-UK-09-0009037');
  assert.strictEqual(boot.settings.ogImageUrl, '/og-cover.jpg');
  assert.strictEqual(boot.settings.facebookUrl, 'https://www.facebook.com/share/1AV4tkUGCB/');
  assert.ok(!('admin_credentials' in boot.settings));
});

test('admin login: only the configured credentials work', async () => {
  assert.strictEqual((await request('POST', '/api/admin/login', { username: 'badal123', password: 'badal123' })).status, 401);
  assert.strictEqual((await request('POST', '/api/admin/login', { username: 'Soarsamacharbypiyush2003', password: PASSWORD })).status, 401, 'old username no longer works');
  assert.strictEqual((await request('POST', '/api/admin/login', { username: USERNAME, password: 'wrong' })).status, 401);
  const r = await request('POST', '/api/admin/login', { username: USERNAME, password: PASSWORD });
  assert.strictEqual(r.status, 200);
  token = r.body.token;
  assert.strictEqual((await request('GET', '/api/admin/me')).body.role, 'superadmin');
});

test('admin endpoints reject missing / forged tokens', async () => {
  assert.strictEqual((await request('GET', '/api/admin/stats', null, false)).status, 401);
  const saved = token;
  token = `${saved.split('.')[0]}.forged`;
  assert.strictEqual((await request('POST', '/api/admin/articles', { title_en: 'x', category: 'national' })).status, 401);
  token = saved;
});

test('articles: create → read → update → delete (persisted)', async () => {
  const bad = await request('POST', '/api/admin/articles', { title_en: 'X', category: 'uttarakhand', district: 'pithoragarh' });
  assert.strictEqual(bad.status, 400, 'uttarakhand needs one of the 12 districts');
  const c = await request('POST', '/api/admin/articles', { title_en: 'Test Story Alpha', title_hi: 'परीक्षण', category: 'uttarakhand', district: 'chamoli', content_en: 'a\n\nb', tags: ['x', ' y '] });
  assert.strictEqual(c.status, 201);
  assert.strictEqual(c.body.slug, 'test-story-alpha');
  assert.strictEqual(c.body.author_en, 'Soar Samachar Desk');
  assert.deepStrictEqual(c.body.tags, ['x', 'y']);
  const dup = await request('POST', '/api/admin/articles', { title_en: 'Test Story Alpha', category: 'national' });
  assert.strictEqual(dup.body.slug, 'test-story-alpha-2');
  assert.strictEqual(dup.body.district, null);
  const pub = await request('GET', '/api/articles/test-story-alpha');
  assert.strictEqual(pub.body.article.title_hi, 'परीक्षण');
  const list = await request('GET', '/api/articles?category=uttarakhand&district=chamoli');
  assert.ok(list.body.items.some((a) => a.slug === 'test-story-alpha'));
  const u = await request('PUT', `/api/admin/articles/${c.body.id}`, { title_en: 'Updated Alpha', is_published: false });
  assert.strictEqual(u.body.title_en, 'Updated Alpha');
  assert.strictEqual((await request('GET', '/api/articles/test-story-alpha')).status, 404, 'drafts are hidden');
  assert.strictEqual((await request('DELETE', `/api/admin/articles/${c.body.id}`)).status, 200);
  assert.strictEqual((await request('GET', `/api/admin/articles/${c.body.id}`)).status, 404);
  await request('DELETE', `/api/admin/articles/${dup.body.id}`);
});

test('uploads accept real images only', async () => {
  const ok = await request('POST', '/api/admin/upload', { data: PNG, name: 'a.png' });
  assert.strictEqual(ok.status, 201);
  const img = await request('GET', ok.body.url);
  assert.strictEqual(img.headers.get('content-type'), 'image/png');
  assert.strictEqual((await request('POST', '/api/admin/upload', { data: 'data:image/svg+xml;base64,PHN2Zz4=' })).status, 400);
  assert.strictEqual((await request('POST', '/api/admin/upload', { data: `data:image/png;base64,${Buffer.from('not a png').toString('base64')}` })).status, 400);
  assert.strictEqual((await request('POST', '/api/admin/articles', { title_en: 'img', category: 'national', image_url: 'javascript:alert(1)' })).status, 400);
});

test('breaking news, episodes, videos, quotes, shows CRUD', async () => {
  const art = await story();
  const b = await request('POST', '/api/admin/breaking', { text_en: 'Flash', article_id: art.id, sort_order: -5 });
  assert.strictEqual(b.status, 201);
  const boot = (await request('GET', '/api/bootstrap')).body;
  assert.strictEqual(boot.breaking[0].text_en, 'Flash');
  assert.strictEqual(boot.breaking[0].article_slug, art.slug);

  assert.strictEqual((await request('POST', '/api/admin/episodes', { show_slug: 'wardat', title_en: 'E1', youtube_url: 'https://vimeo.com/1' })).status, 400);
  const e = await request('POST', '/api/admin/episodes', { show_slug: 'wardat', title_en: 'Episode One', youtube_url: 'https://youtu.be/dQw4w9WgXcQ', article_en: 'Story' });
  assert.strictEqual(e.body.youtube_id, 'dQw4w9WgXcQ');
  const ep = await request('GET', `/api/episodes/wardat/${e.body.slug}`);
  assert.strictEqual(ep.body.episode.article_en, 'Story');

  const v = await request('POST', '/api/admin/videos', { youtube_url: 'https://www.youtube.com/watch?v=jNQXAC9IVRw' });
  assert.strictEqual(v.body.youtube_id, 'jNQXAC9IVRw');
  assert.ok((await request('GET', '/api/videos')).body.some((x) => x.youtube_id === 'jNQXAC9IVRw'));

  const q = await request('POST', '/api/admin/quotes', { text_en: 'Pinned', author_en: 'Me' });
  await request('PUT', '/api/admin/settings', { quoteMode: 'fixed', fixedQuoteId: q.body.id });
  assert.strictEqual((await request('GET', '/api/bootstrap')).body.quote.text_en, 'Pinned');

  const s = await request('PUT', '/api/admin/shows/dewal', { tagline_en: 'Folk tales!' });
  assert.strictEqual(s.body.tagline_en, 'Folk tales!');
  const created = await request('POST', '/api/admin/shows', { name_hi: 'पहाड़ की बात', name_en: 'Pahad Ki Baat' });
  assert.strictEqual(created.status, 201);
  assert.strictEqual(created.body.slug, 'pahad-ki-baat');
  assert.strictEqual((await request('POST', '/api/admin/shows', { name_en: 'Only English' })).status, 400, 'Hindi name required');
  assert.strictEqual((await request('PUT', '/api/admin/shows/pahad-ki-baat', { youtube_playlist_url: 'javascript:alert(1)' })).status, 400);
  const epNew = await request('POST', '/api/admin/episodes', { show_slug: 'pahad-ki-baat', title_en: 'Ep 1', youtube_url: 'https://youtu.be/dQw4w9WgXcQ' });
  assert.strictEqual(epNew.status, 201, 'episodes can use a show created in admin');
  assert.strictEqual((await request('DELETE', '/api/admin/shows/pahad-ki-baat')).status, 409, 'a show with episodes cannot be deleted');
  await request('DELETE', `/api/admin/episodes/${epNew.body.id}`);
  assert.strictEqual((await request('DELETE', '/api/admin/shows/pahad-ki-baat')).status, 200);
  assert.strictEqual((await request('POST', '/api/admin/episodes', { show_slug: 'pahad-ki-baat', title_en: 'x', youtube_url: 'https://youtu.be/dQw4w9WgXcQ' })).status, 400, 'deleted show is gone');
});

test('settings save + sanitize (unknown keys ignored, private keys hidden)', async () => {
  const r = await request('PUT', '/api/admin/settings', { taglineEn: 'New line', hacker: 'x', showWeather: 0, admin_credentials: { username: 'x' } });
  assert.strictEqual(r.body.taglineEn, 'New line');
  assert.strictEqual(r.body.showWeather, false);
  assert.ok(!('hacker' in r.body) && !('admin_credentials' in r.body));
});

test('donor registration uses the admin-defined form and lands in admin as pending', async () => {
  const form = (await request('GET', '/api/admin/settings')).body.donorForm;
  form.fields = form.fields.filter((f) => f.key !== 'age');
  form.fields.push({ key: 'occupation', type: 'select', required: true, label_en: 'Occupation', label_hi: 'व्यवसाय', options: [{ value: 'student', label_en: 'Student', label_hi: 'छात्र' }] });
  await request('PUT', '/api/admin/settings', { donorForm: form });

  const base = { full_name: 'Rahul', district: 'pithoragarh', area: 'Silthaam', blood_group: 'A+', mobile: '9876543210', available: 'yes', consent: true, share_phone: true };
  const missing = await request('POST', '/api/donors', base, false);
  assert.strictEqual(missing.status, 400);
  assert.ok(missing.body.details.occupation);
  const r = await request('POST', '/api/donors', { ...base, occupation: 'student' }, false);
  assert.strictEqual(r.status, 201);
  assert.strictEqual((await request('POST', '/api/donors', { ...base, occupation: 'student' }, false)).status, 409, 'duplicate blocked');

  assert.strictEqual((await request('GET', '/api/donors?group=A%2B')).body.length, 0, 'pending donors are private');
  const adminList = (await request('GET', '/api/admin/donors?status=pending')).body;
  const d = adminList.find((x) => x.full_name === 'Rahul');
  assert.deepStrictEqual(d.extra, { occupation: 'student' });
  await request('PUT', `/api/admin/donors/${d.id}`, { status: 'approved' });
  const pub = (await request('GET', '/api/donors?group=A%2B&district=pithoragarh')).body;
  assert.strictEqual(pub[0].mobile, '9876543210', 'shared phone is public');

  await request('PUT', `/api/admin/donors/${d.id}`, { share_phone: false });
  assert.strictEqual((await request('GET', '/api/donors?group=A%2B')).body[0].mobile, '98XXXXXX10', 'phone masked without consent');
  await request('PUT', `/api/admin/donors/${d.id}`, { is_active: false });
  assert.strictEqual((await request('GET', '/api/donors?group=A%2B')).body.length, 0, 'inactive hidden');
  assert.strictEqual((await request('DELETE', `/api/admin/donors/${d.id}`)).status, 200);
});

test('sitemap lists districts, shows, new sections, pages and articles', async () => {
  const art = await story({ category: 'health' });
  const r = await request('GET', '/sitemap.xml');
  assert.match(r.headers.get('content-type'), /xml/);
  for (const p of ['/uttarakhand/rudraprayag', '/soar-special/siyasatnama', `/news/${art.slug}`, '/category/health', '/category/sanskriti', '/disclaimer', '/advertise-with-us']) {
    assert.ok(r.body.includes(p), p);
  }
  const news = await request('GET', '/news-sitemap.xml');
  assert.match(news.headers.get('content-type'), /xml/);
  assert.ok(news.body.includes('<news:news>') && news.body.includes(art.slug));
});

test('robots.txt and llms.txt are generated from settings', async () => {
  const r = await request('GET', '/robots.txt', null, false);
  assert.match(r.headers.get('content-type'), /text\/plain/);
  assert.ok(r.body.includes('Disallow: /admin') && r.body.includes('Sitemap: https://soarsamachar.vercel.app/sitemap.xml'));
  assert.ok(r.body.includes('User-agent: GPTBot') && r.body.includes('/news-sitemap.xml'));
  const l = await request('GET', '/llms.txt', null, false);
  assert.ok(l.body.startsWith('# Soar Samachar') && l.body.includes('## Latest stories') && l.body.includes('UDYAM-UK-09-0009037'));
});

test('link-preview bots and AI crawlers get server-rendered meta with the cover image', async () => {
  const art = await story({ title_hi: 'बॉट परीक्षण खबर', summary_hi: 'सारांश यहाँ', content_hi: 'पहला पैरा।\n\n[youtube: https://youtu.be/dQw4w9WgXcQ]\n\nअंतिम पैरा।', image_url: '' });
  const base = `http://127.0.0.1:${server.address().port}`;
  const bot = await fetch(`${base}/news/${encodeURIComponent(art.slug)}`, { headers: { 'User-Agent': 'WhatsApp/2.23.20.0 A' } });
  const html = await bot.text();
  assert.strictEqual(bot.status, 200);
  assert.ok(html.includes('<meta property="og:title" content="बॉट परीक्षण खबर">'));
  assert.ok(html.includes('og-cover.jpg'), 'falls back to the site cover image');
  assert.ok(html.includes('"@type":"NewsArticle"') && html.includes('"@type":"BreadcrumbList"') && html.includes('NewsMediaOrganization'));
  assert.ok(html.includes('<p>पहला पैरा।</p>') && html.includes('youtube.com/watch?v=dQw4w9WgXcQ'), 'readable text for AI crawlers');
  assert.ok(!html.includes('http-equiv="refresh"'), 'no redirect loop on the page URL itself');
  const home = await (await fetch(`${base}/category/health`, { headers: { 'User-Agent': 'facebookexternalhit/1.1' } })).text();
  assert.ok(home.includes('हेल्थ') && home.includes('og:image'));
  const gpt = await fetch(`${base}/uttarakhand/chamoli`, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; GPTBot/1.2)' } });
  assert.ok((await gpt.text()).includes('चमोली'));
  const missing = await fetch(`${base}/news/nope-nope`, { headers: { 'User-Agent': 'Twitterbot/1.0' } });
  assert.strictEqual(missing.status, 404);
  const viaVercel = await request('GET', `/api?og=/news/${encodeURIComponent(art.slug)}`, null, false);
  assert.ok(String(viaVercel.body).includes('बॉट परीक्षण खबर'), 'vercel rewrite form works');
});

test('photos and YouTube videos inside a story are validated', async () => {
  const bad = await request('POST', '/api/admin/articles', { title_en: 'Media bad', category: 'national', content_en: 'Intro\n\n[youtube: https://vimeo.com/1]' });
  assert.strictEqual(bad.status, 400);
  assert.ok(bad.body.details.content_en);
  const badImg = await request('POST', '/api/admin/articles', { title_en: 'Media bad 2', category: 'national', content_hi: '[photo: javascript:alert(1)]' });
  assert.strictEqual(badImg.status, 400);
  const ok = await story({ category: 'sanskriti', content_en: 'Intro\n\n[photo: /api/media/1 | Caption]\n\nhttps://youtu.be/dQw4w9WgXcQ\n\nEnd' });
  const pub = (await request('GET', `/api/articles/${ok.slug}`)).body.article;
  assert.ok(pub.content_en.includes('[photo: /api/media/1 | Caption]'));
  const home = (await request('GET', '/api/home')).body;
  assert.ok(home.sanskriti.some((a) => a.slug === ok.slug), 'culture section on the homepage');
});

test('contact form: validation, spam protection, admin messages', async () => {
  const bad = await request('POST', '/api/contact', { name: 'A', email: 'nope', message: 'short' }, false);
  assert.strictEqual(bad.status, 400);
  assert.deepStrictEqual(Object.keys(bad.body.details).sort(), ['email', 'message', 'name']);
  const honeypot = await request('POST', '/api/contact', { name: 'Bot', email: 'b@x.com', message: 'Buy cheap things now!!', website: 'spam.com' }, false);
  assert.strictEqual(honeypot.status, 201);
  const tooFast = await request('POST', '/api/contact', { name: 'Fast Bot', email: 'b@x.com', message: 'Typed in 0.2 seconds', elapsed: 200 }, false);
  assert.strictEqual(tooFast.status, 201);
  const good = await request('POST', '/api/contact', { name: 'Ramesh', phone: '+91 98765 43210', kind: 'advertise', subject: 'Shop', message: 'I want to advertise my shop.', elapsed: 9000 }, false);
  assert.strictEqual(good.status, 201);
  const list = (await request('GET', '/api/admin/messages')).body;
  assert.strictEqual(list.length, 1, 'bots were dropped silently');
  assert.strictEqual(list[0].kind, 'advertise');
  assert.strictEqual(list[0].phone, '9876543210');
  assert.strictEqual(list[0].status, 'new');
  assert.strictEqual((await request('PUT', `/api/admin/messages/${list[0].id}`, { status: 'replied' })).body.status, 'replied');
  assert.strictEqual((await request('PUT', `/api/admin/messages/${list[0].id}`, { status: 'weird' })).status, 400);
  assert.strictEqual((await request('POST', '/api/admin/messages', { name: 'x' })).status, 405);
  assert.strictEqual((await request('GET', '/api/admin/stats')).body.messages.total, 1);
  let last;
  for (let i = 0; i < 3; i++) last = await request('POST', '/api/contact', { name: 'Flood', email: 'f@x.com', message: 'Flooding the inbox', elapsed: 9000 }, false);
  assert.strictEqual(last.status, 429, 'max 5 submissions per 10 minutes per device');
  assert.strictEqual((await request('GET', '/api/admin/messages', null, false)).status, 401);
});

test('analytics: anonymous page views, bots ignored, admin report', async () => {
  const base = `http://127.0.0.1:${server.address().port}`;
  const send = (body, ua) => fetch(`${base}/api/track`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'User-Agent': ua }, body: JSON.stringify(body) });
  const phone = 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36';
  await send({ p: '/', r: 'https://www.google.com/', v: 1 }, phone);
  await send({ p: '/', r: 'https://www.google.com/', v: 0 }, phone);
  await send({ p: '/category/health', r: 'https://l.facebook.com/x', v: 1 }, 'Mozilla/5.0 (Windows NT 10.0) Chrome/120');
  await send({ p: '/', v: 1 }, 'facebookexternalhit/1.1');
  await send({ p: '/admin/articles', v: 1 }, phone);
  const a = (await request('GET', '/api/admin/analytics?days=7')).body;
  assert.strictEqual(a.series.length, 7);
  assert.strictEqual(a.totals.views, 3);
  assert.strictEqual(a.totals.visitors, 2);
  assert.deepStrictEqual(a.pages.map((x) => [x.path, x.views]), [['/', 2], ['/category/health', 1]]);
  assert.deepStrictEqual(a.sources.map((x) => x.value).sort(), ['facebook', 'google']);
  assert.ok(a.devices.some((x) => x.value === 'mobile' && x.n === 2));
  assert.strictEqual((await request('GET', '/api/admin/stats')).body.traffic.today, 3);
  assert.strictEqual((await request('GET', '/api/admin/analytics', null, false)).status, 401);
});

test('upgrading an old database removes demo stories and stock images', async () => {
  const { getDb } = require('../db');
  const { ensureSchema, resetSchemaCache } = require('../schema');
  const db = getDb();
  const stock = 'https://images.unsplash.com/photo-1?auto=format';
  const [demo] = await db.query(`INSERT INTO articles (slug, title_en, category, district, image_url) VALUES ('munsiyari-snowfall-tourists-arrive', 'Demo', 'pithoragarh', 'pithoragarh', $1) RETURNING id`, [stock]);
  await db.query('INSERT INTO breaking_news (text_en, article_id) VALUES ($1, $2)', ['Demo flash', demo.id]);
  const [own] = await db.query(`INSERT INTO articles (slug, title_en, category, image_url) VALUES ('my-own-story', 'Mine', 'national', $1) RETURNING id`, [stock]);
  await db.query('UPDATE shows SET image_url = $1', [stock]);
  await db.query(`UPDATE settings SET value = '"3"'::jsonb WHERE key = 'schema_version'`);
  resetSchemaCache();
  await ensureSchema();
  assert.strictEqual((await db.query('SELECT 1 FROM articles WHERE id = $1', [demo.id])).length, 0, 'demo story deleted');
  assert.strictEqual((await db.query("SELECT 1 FROM breaking_news WHERE text_en = 'Demo flash'")).length, 0, 'its breaking item too');
  const mine = (await db.query('SELECT image_url FROM articles WHERE id = $1', [own.id]))[0];
  assert.strictEqual(mine.image_url, '', 'admin story kept, only the stock photo removed');
  assert.strictEqual((await db.query("SELECT 1 FROM shows WHERE image_url <> ''")).length, 0);
  await db.query('DELETE FROM articles WHERE id = $1', [own.id]);
});

test('update password, then reset back to default', async () => {
  assert.strictEqual((await request('GET', '/api/admin/account')).body.usingDefault, true);
  assert.strictEqual((await request('PUT', '/api/admin/password', { currentPassword: 'nope', newPassword: 'abcdefgh1' })).status, 400);
  assert.strictEqual((await request('PUT', '/api/admin/password', { currentPassword: PASSWORD, newPassword: 'short' })).status, 400, 'min 8 chars');
  assert.strictEqual((await request('PUT', '/api/admin/password', { currentPassword: PASSWORD, newPassword: 'NewPass#2026', confirmPassword: 'Different#1' })).status, 400, 'confirm must match');
  const oldToken = token;
  const ok = await request('PUT', '/api/admin/password', { currentPassword: PASSWORD, newUsername: USERNAME, newPassword: 'NewPass#2026', confirmPassword: 'NewPass#2026' });
  assert.strictEqual(ok.status, 200);
  assert.ok(ok.body.token, 'this device gets a fresh token');
  assert.strictEqual((await request('GET', '/api/admin/me')).status, 401, 'sessions from before the password change are logged out');
  token = ok.body.token;
  assert.strictEqual((await request('GET', '/api/admin/me')).status, 200);
  assert.notStrictEqual(oldToken, token);
  assert.strictEqual((await request('POST', '/api/admin/login', { username: USERNAME, password: PASSWORD })).status, 401, 'old password rejected');
  assert.strictEqual((await request('POST', '/api/admin/login', { username: USERNAME, password: 'NewPass#2026' })).status, 200);
  const acct = (await request('GET', '/api/admin/account')).body;
  assert.strictEqual(acct.usingDefault, false);
  assert.ok(acct.passwordUpdatedAt);

  assert.strictEqual((await request('POST', '/api/admin/password/reset', { currentPassword: 'wrong' })).status, 400, 'reset needs current password');
  const reset = await request('POST', '/api/admin/password/reset', { currentPassword: 'NewPass#2026' });
  assert.strictEqual(reset.body.username, USERNAME);
  token = reset.body.token;
  assert.strictEqual((await request('POST', '/api/admin/login', { username: USERNAME, password: 'NewPass#2026' })).status, 401);
  assert.strictEqual((await request('POST', '/api/admin/login', { username: USERNAME, password: PASSWORD })).status, 200, 'default login restored');
  assert.strictEqual((await request('POST', '/api/admin/password/reset', { currentPassword: PASSWORD }, false)).status, 401, 'reset requires login');
});

test('ADMIN_RESET_CREDENTIALS=1 restores the default login (forgot password)', async () => {
  const changed = await request('PUT', '/api/admin/password', { currentPassword: PASSWORD, newUsername: USERNAME, newPassword: 'Forgotten#99', confirmPassword: 'Forgotten#99' });
  token = changed.body.token;
  assert.strictEqual((await request('POST', '/api/admin/login', { username: USERNAME, password: PASSWORD })).status, 401);
  process.env.ADMIN_RESET_CREDENTIALS = '1';
  try {
    const r = await request('POST', '/api/admin/login', { username: USERNAME, password: PASSWORD });
    assert.strictEqual(r.status, 200);
    token = r.body.token;
    // put the default login back for the tests that follow
    await request('POST', '/api/admin/password/reset', { currentPassword: PASSWORD });
  } finally {
    delete process.env.ADMIN_RESET_CREDENTIALS;
  }
  token = (await request('POST', '/api/admin/login', { username: USERNAME, password: PASSWORD })).body.token;
});

test('advertisements: CRUD, validation, schedule, placement, click tracking', async () => {
  const img = (await request('POST', '/api/admin/upload', { data: PNG })).body.url;
  assert.strictEqual((await request('POST', '/api/admin/ads', { title_en: 'No image' })).status, 400, 'image required');
  assert.strictEqual((await request('POST', '/api/admin/ads', { image_url: img, placement: 'sidebar' })).status, 400);
  assert.strictEqual((await request('POST', '/api/admin/ads', { image_url: img, link_url: 'javascript:alert(1)' })).status, 400);
  assert.strictEqual((await request('POST', '/api/admin/ads', { image_url: img, start_date: '2030-02-01', end_date: '2030-01-01' })).status, 400);

  const live = (await request('POST', '/api/admin/ads', { image_url: img, title_en: 'Live ad', link_url: 'https://example.com/shop', ad_type: 'area', area: 'Pithoragarh' })).body;
  const popupOnly = (await request('POST', '/api/admin/ads', { image_url: img, title_en: 'Popup ad', placement: 'popup', phone: '+91 93899 25581' })).body;
  await request('POST', '/api/admin/ads', { image_url: img, title_en: 'Future ad', start_date: '2099-01-01' });
  await request('POST', '/api/admin/ads', { image_url: img, title_en: 'Old ad', end_date: '2000-01-01' });
  const paused = (await request('POST', '/api/admin/ads', { image_url: img, title_en: 'Paused ad', is_active: false })).body;

  const pub = (await request('GET', '/api/ads', null, false)).body.map((a) => a.title_en);
  assert.ok(pub.includes('Live ad') && pub.includes('Popup ad'));
  for (const hidden of ['Future ad', 'Old ad', 'Paused ad']) assert.ok(!pub.includes(hidden), `${hidden} must not be public`);

  const go = await fetch(`http://127.0.0.1:${server.address().port}/api/ads/${live.id}/go`, { redirect: 'manual' });
  assert.strictEqual(go.status, 302);
  assert.strictEqual(go.headers.get('location'), 'https://example.com/shop');
  const go2 = await fetch(`http://127.0.0.1:${server.address().port}/api/ads/${popupOnly.id}/go`, { redirect: 'manual' });
  assert.strictEqual(go2.headers.get('location'), 'tel:+919389925581', 'phone used when no link');
  const after = (await request('GET', `/api/admin/ads/${live.id}`)).body;
  assert.strictEqual(after.clicks, 1);

  await request('PUT', `/api/admin/ads/${paused.id}`, { is_active: true });
  assert.ok((await request('GET', '/api/ads', null, false)).body.some((a) => a.title_en === 'Paused ad'), 'reactivated');
  assert.strictEqual((await request('DELETE', `/api/admin/ads/${paused.id}`)).status, 200);

  await request('PUT', '/api/admin/settings', { adsEnabled: false });
  assert.deepStrictEqual((await request('GET', '/api/ads', null, false)).body, [], 'master switch hides all ads');
  const s = (await request('PUT', '/api/admin/settings', { adsEnabled: true, adPopupSeconds: '99', adPhone: '+91 93899 25581' })).body;
  assert.strictEqual(s.adPopupSeconds, '30', 'popup seconds clamped');
  assert.ok((await request('GET', '/api/admin/stats')).body.ads.total >= 4);
});

test('top slider ads, call/WhatsApp click counting, safe links (no open redirect)', async () => {
  const img = (await request('POST', '/api/admin/upload', { data: PNG })).body.url;
  for (const link of ['//evil.example', '/\\evil.example', 'javascript:alert(1)', 'data:text/html,x']) {
    assert.strictEqual((await request('POST', '/api/admin/ads', { image_url: img, link_url: link })).status, 400, `rejects ${link}`);
    assert.strictEqual((await request('POST', '/api/admin/breaking', { text_en: 'x', link_url: link })).status, 400, `breaking rejects ${link}`);
  }
  assert.strictEqual((await request('POST', '/api/admin/ads', { image_url: img, placement: 'none' })).status, 400, 'an ad must be shown somewhere');
  assert.strictEqual((await request('POST', '/api/admin/ads', { image_url: img, phone: 'call me' })).status, 400, 'phone validated');
  const slide = await request('POST', '/api/admin/ads', { image_url: img, title_en: 'Slider ad', placement: 'none', top_slider: true, phone: '+91 98765 43210', whatsapp: '+91 91234 56789' });
  assert.strictEqual(slide.status, 201);
  const pub = (await request('GET', '/api/ads', null, false)).body.find((a) => a.id === slide.body.id);
  assert.strictEqual(pub.top_slider, true);
  assert.strictEqual(pub.whatsapp, '+91 91234 56789');
  assert.strictEqual((await request('POST', `/api/ads/${slide.body.id}/click`, {}, false)).status, 200);
  assert.strictEqual((await request('GET', `/api/admin/ads/${slide.body.id}`)).body.clicks, 1, 'call / WhatsApp taps are counted');
  const s = (await request('PUT', '/api/admin/settings', { topSliderSeconds: '1', topSliderMax: '3' })).body;
  assert.strictEqual(s.topSliderSeconds, '2', 'slider speed clamped');
  await request('DELETE', `/api/admin/ads/${slide.body.id}`);
});

test('settings refuse unsafe links; X-Forwarded-For cannot dodge rate limits', async () => {
  const r = await request('PUT', '/api/admin/settings', { facebookUrl: 'javascript:alert(1)' });
  assert.strictEqual(r.status, 400);
  assert.ok(r.body.details.facebookUrl);
  assert.strictEqual((await request('PUT', '/api/admin/settings', { logoUrl: '//evil.example/x.png' })).status, 400);
  assert.strictEqual((await request('PUT', '/api/admin/settings', { siteUrl: '/relative' })).status, 400, 'site URL must be absolute');
  const ok = (await request('PUT', '/api/admin/settings', { instagramUrl: 'https://instagram.com/soar', siteUrl: 'https://soarsamachar.vercel.app/' })).body;
  assert.strictEqual(ok.instagramUrl, 'https://instagram.com/soar');
  assert.strictEqual(ok.siteUrl, 'https://soarsamachar.vercel.app');

  const base = `http://127.0.0.1:${server.address().port}`;
  let limited = false;
  for (let i = 0; i < 25 && !limited; i++) {
    const res = await fetch(`${base}/api/admin/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': `10.0.0.${i}` }, body: JSON.stringify({ username: 'x', password: 'y' }),
    });
    limited = res.status === 429;
  }
  assert.ok(limited, 'a fake X-Forwarded-For per request does not reset the login limit');
});

test('पर्यटन: temples and other tourist places', async () => {
  const t1 = await story({ category: 'mandir', title_en: 'Patal Bhuvaneshwar temple' });
  const t2 = await story({ category: 'paryatan-sthal', title_en: 'Munsiyari meadows' });
  const home = (await request('GET', '/api/home', null, false)).body;
  assert.ok(home.mandir.some((a) => a.id === t1.id));
  assert.ok(home.paryatanSthal.some((a) => a.id === t2.id));
  const group = (await request('GET', '/api/articles?category=paryatan', null, false)).body;
  assert.deepStrictEqual(group.items.map((a) => a.id).sort(), [t1.id, t2.id].sort(), 'the पर्यटन page lists both');
  const sm = (await request('GET', '/api/sitemap', null, false)).body;
  assert.ok(sm.includes('/paryatan</loc>') && sm.includes('/category/mandir</loc>'));
  const bot = await fetch(`http://127.0.0.1:${server.address().port}/api/og?path=/paryatan`);
  assert.ok((await bot.text()).includes(`/news/${t2.slug}`), 'bot page lists the tourist-place story');
});

test('share page returns Open Graph tags and forwards to the article', async () => {
  const art = await story({ title_hi: 'शेयर <script>alert(1)</script> खबर' });
  const r = await request('GET', `/api/share/${encodeURIComponent(art.slug)}`, null, false);
  assert.match(r.headers.get('content-type'), /text\/html/);
  assert.ok(r.body.includes('property="og:title"') && r.body.includes('property="og:image"'));
  assert.ok(r.body.includes(`/news/${encodeURIComponent(art.slug)}`));
  assert.ok(!r.body.includes('<script>alert(1)'), 'headline is escaped');
  assert.strictEqual((r.body.match(/<script>/g) || []).length, 1, 'only the redirect script (plus JSON-LD)');
  assert.ok(r.body.includes('http-equiv="refresh"'), 'share links forward readers to the story');
  const missing = await fetch(`http://127.0.0.1:${server.address().port}/api/share/does-not-exist`, { redirect: 'manual' });
  assert.strictEqual(missing.status, 302);
});

test('public quotes list for the Thought of the Day page', async () => {
  const q = (await request('GET', '/api/quotes', null, false)).body;
  assert.ok(Array.isArray(q) && q.length >= 5);
  assert.ok(q.every((x) => x.text_hi || x.text_en));
});

test('admin saves show up at once: public JSON is never served stale (no-cache + ETag revalidation)', async () => {
  const port = server.address().port;
  const first = await fetch(`http://127.0.0.1:${port}/api/bootstrap`);
  assert.strictEqual(first.headers.get('cache-control'), 'no-cache', 'no CDN s-maxage / stale-while-revalidate');
  const etag = first.headers.get('etag');
  assert.ok(etag && etag.startsWith('W/"'));
  await first.text();
  const again = await fetch(`http://127.0.0.1:${port}/api/bootstrap`, { headers: { 'If-None-Match': etag } });
  assert.strictEqual(again.status, 304, 'unchanged data revalidates cheaply');
  const saved = await request('PUT', '/api/admin/settings', { siteNameEn: 'Soar Instant' });
  assert.strictEqual(saved.status, 200);
  const after = await fetch(`http://127.0.0.1:${port}/api/bootstrap`, { headers: { 'If-None-Match': etag } });
  assert.strictEqual(after.status, 200, 'changed data is sent again right after the save');
  assert.strictEqual((await after.json()).settings.siteNameEn, 'Soar Instant');
  await request('PUT', '/api/admin/settings', { siteNameEn: 'Soar Samachar' });
  // admin responses stay private
  assert.strictEqual((await request('GET', '/api/admin/settings')).headers.get('cache-control'), 'no-store');
});

test('admin can rename menu items and section titles (labels are sanitized)', async () => {
  const r = await request('PUT', '/api/admin/settings', {
    labels: {
      nav_home: { hi: '  मुखपृष्ठ ', en: 'Front Page' },
      latestPublished: { hi: '', en: 'Just In' },
      'bad key!': { hi: 'x', en: 'x' },
      empty: { hi: '', en: '' },
      long: { hi: 'क'.repeat(500), en: '' },
      notObject: 'text',
    },
  });
  assert.strictEqual(r.status, 200, JSON.stringify(r.body));
  const labels = (await request('GET', '/api/bootstrap', null, false)).body.settings.labels;
  assert.deepStrictEqual(labels.nav_home, { hi: 'मुखपृष्ठ', en: 'Front Page' });
  assert.deepStrictEqual(labels.latestPublished, { hi: '', en: 'Just In' });
  assert.strictEqual(labels.long.hi.length, 160);
  assert.ok(!('bad key!' in labels) && !('empty' in labels) && !('notObject' in labels));
  await request('PUT', '/api/admin/settings', { labels: {} });
  assert.deepStrictEqual((await request('GET', '/api/bootstrap', null, false)).body.settings.labels, {});
});

test('/.well-known/ard.json is a valid Agent Resource Discovery manifest', async () => {
  const res = await fetch(`http://127.0.0.1:${server.address().port}/.well-known/ard.json`);
  assert.strictEqual(res.status, 200);
  assert.match(res.headers.get('content-type'), /application\/json/);
  const ard = await res.json();
  assert.ok(Array.isArray(ard.entries) && ard.entries.length >= 2);
  for (const e of ard.entries) {
    assert.match(e.identifier, /^urn:air:[a-zA-Z0-9.-]+:[^:]+(:[^:]+)?$/);
    assert.ok(e.displayName && e.type && /^[a-z]+\/[a-z0-9.+-]+$/.test(e.type));
    assert.ok(/^https?:\/\//.test(e.url) && !('data' in e), 'absolute url, exactly one of url/data');
    assert.ok(e.representativeQueries.length >= 2 && e.representativeQueries.length <= 5);
    assert.ok(!Number.isNaN(Date.parse(e.updatedAt)));
  }
  const head = await fetch(`http://127.0.0.1:${server.address().port}/.well-known/ard.json`, { method: 'HEAD' });
  assert.strictEqual(head.status, 200);
});

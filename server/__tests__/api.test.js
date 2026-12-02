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

test('health + seeded content', async () => {
  assert.strictEqual((await request('GET', '/api/health')).body.status, 'ok');
  const home = (await request('GET', '/api/home')).body;
  assert.ok(home.featured.length > 0 && home.uttarakhand.length > 0 && home.pithoragarh.length > 0);
  assert.ok(home.featured.every((a) => a.author_hi === 'सोर समाचार डेस्क' && a.author_en === 'Soar Samachar Desk'));
  const boot = (await request('GET', '/api/bootstrap')).body;
  assert.strictEqual(boot.shows.length, 4);
  assert.ok(boot.quote && boot.breaking.length > 0);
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
  const art = (await request('GET', '/api/articles?limit=1')).body.items[0];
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
  assert.strictEqual((await request('DELETE', '/api/admin/shows/dewal')).status, 405, 'shows cannot be deleted');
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

test('sitemap lists districts, shows and articles', async () => {
  const r = await request('GET', '/sitemap.xml');
  assert.match(r.headers.get('content-type'), /xml/);
  for (const p of ['/uttarakhand/rudraprayag', '/soar-special/siyasatnama', '/news/']) assert.ok(r.body.includes(p), p);
});

test('update password, then reset back to default', async () => {
  assert.strictEqual((await request('GET', '/api/admin/account')).body.usingDefault, true);
  assert.strictEqual((await request('PUT', '/api/admin/password', { currentPassword: 'nope', newPassword: 'abcdefgh1' })).status, 400);
  assert.strictEqual((await request('PUT', '/api/admin/password', { currentPassword: PASSWORD, newPassword: 'short' })).status, 400, 'min 8 chars');
  assert.strictEqual((await request('PUT', '/api/admin/password', { currentPassword: PASSWORD, newPassword: 'NewPass#2026', confirmPassword: 'Different#1' })).status, 400, 'confirm must match');
  const ok = await request('PUT', '/api/admin/password', { currentPassword: PASSWORD, newUsername: USERNAME, newPassword: 'NewPass#2026', confirmPassword: 'NewPass#2026' });
  assert.strictEqual(ok.status, 200);
  assert.strictEqual((await request('POST', '/api/admin/login', { username: USERNAME, password: PASSWORD })).status, 401, 'old password rejected');
  assert.strictEqual((await request('POST', '/api/admin/login', { username: USERNAME, password: 'NewPass#2026' })).status, 200);
  const acct = (await request('GET', '/api/admin/account')).body;
  assert.strictEqual(acct.usingDefault, false);
  assert.ok(acct.passwordUpdatedAt);

  assert.strictEqual((await request('POST', '/api/admin/password/reset', { currentPassword: 'wrong' })).status, 400, 'reset needs current password');
  const reset = await request('POST', '/api/admin/password/reset', { currentPassword: 'NewPass#2026' });
  assert.strictEqual(reset.body.username, USERNAME);
  assert.strictEqual((await request('POST', '/api/admin/login', { username: USERNAME, password: 'NewPass#2026' })).status, 401);
  assert.strictEqual((await request('POST', '/api/admin/login', { username: USERNAME, password: PASSWORD })).status, 200, 'default login restored');
  assert.strictEqual((await request('POST', '/api/admin/password/reset', { currentPassword: PASSWORD }, false)).status, 401, 'reset requires login');
});

test('ADMIN_RESET_CREDENTIALS=1 restores the default login (forgot password)', async () => {
  await request('PUT', '/api/admin/password', { currentPassword: PASSWORD, newUsername: USERNAME, newPassword: 'Forgotten#99', confirmPassword: 'Forgotten#99' });
  assert.strictEqual((await request('POST', '/api/admin/login', { username: USERNAME, password: PASSWORD })).status, 401);
  process.env.ADMIN_RESET_CREDENTIALS = '1';
  try {
    assert.strictEqual((await request('POST', '/api/admin/login', { username: USERNAME, password: PASSWORD })).status, 200);
  } finally {
    delete process.env.ADMIN_RESET_CREDENTIALS;
  }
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

test('share page returns Open Graph tags and forwards to the article', async () => {
  const art = (await request('GET', '/api/articles?limit=1')).body.items[0];
  const r = await request('GET', `/api/share/${encodeURIComponent(art.slug)}`, null, false);
  assert.match(r.headers.get('content-type'), /text\/html/);
  assert.ok(r.body.includes('property="og:title"') && r.body.includes('property="og:image"'));
  assert.ok(r.body.includes(`/news/${encodeURIComponent(art.slug)}`));
  assert.ok(!/<script>[^<]*<\/script>.*<script>/s.test(r.body));
  const missing = await fetch(`http://127.0.0.1:${server.address().port}/api/share/does-not-exist`, { redirect: 'manual' });
  assert.strictEqual(missing.status, 302);
});

test('public quotes list for the Thought of the Day page', async () => {
  const q = (await request('GET', '/api/quotes', null, false)).body;
  assert.ok(Array.isArray(q) && q.length >= 5);
  assert.ok(q.every((x) => x.text_hi || x.text_en));
});

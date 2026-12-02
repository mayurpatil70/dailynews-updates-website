const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const U = require('../util');
const C = require('../constants');
const { sanitizeDonorForm, validateSubmission, DEFAULT_DONOR_FORM } = require('../donorForm');

test('parseYouTubeId handles all common link formats', () => {
  const id = 'dQw4w9WgXcQ';
  for (const u of [
    `https://www.youtube.com/watch?v=${id}`, `https://youtu.be/${id}?si=x`, `https://m.youtube.com/watch?v=${id}&t=10`,
    `https://www.youtube.com/shorts/${id}`, `https://www.youtube.com/embed/${id}`, `https://www.youtube.com/live/${id}`, `youtube.com/watch?v=${id}`, id,
  ]) assert.strictEqual(U.parseYouTubeId(u), id, u);
  for (const bad of ['', 'https://vimeo.com/123', 'https://youtube.com/watch?v=short', 'not a url']) assert.strictEqual(U.parseYouTubeId(bad), '');
});

test('slugify keeps English & Devanagari, strips symbols', () => {
  assert.strictEqual(U.slugify('New Bridge: Opened in Bageshwar!'), 'new-bridge-opened-in-bageshwar');
  assert.strictEqual(U.slugify('पिथौरागढ़ में बर्फबारी'), 'पिथौरागढ़-में-बर्फबारी');
});

test('mobile helpers', () => {
  assert.strictEqual(U.normalizeMobile('+91 98765 43210'), '9876543210');
  assert.strictEqual(U.normalizeMobile('09876543210'), '9876543210');
  assert.strictEqual(U.maskMobile('9876543210'), '98XXXXXX10');
});

test('frontend and server constants stay in sync', () => {
  const src = fs.readFileSync(path.join(__dirname, '../../src/data/constants.js'), 'utf8');
  for (const d of C.ALL_DISTRICTS) assert.ok(src.includes(`slug: '${d}'`), d);
  for (const s of C.SHOWS) assert.ok(src.includes(s), s);
  for (const c of C.CATEGORIES) assert.ok(src.includes(`slug: '${c}'`), c);
  for (const g of C.BLOOD_GROUPS) assert.ok(src.includes(`code: '${g}'`), g);
  assert.strictEqual(C.ALL_DISTRICTS.length, 13);
  assert.strictEqual(C.UTTARAKHAND_DISTRICTS.length, 12);
});

test('donor form sanitizer re-adds core fields and locks their types', () => {
  const f = sanitizeDonorForm({ fields: [{ key: 'mobile', type: 'text', required: false, label_en: 'Phone' }, { key: 'bad key', type: 'text' }, { key: 'hobby', type: 'evil' }] });
  const keys = f.fields.map((x) => x.key);
  for (const k of ['full_name', 'district', 'blood_group', 'mobile', 'consent']) assert.ok(keys.includes(k), k);
  const mobile = f.fields.find((x) => x.key === 'mobile');
  assert.strictEqual(mobile.type, 'tel');
  assert.strictEqual(mobile.required, true);
  assert.ok(!keys.includes('bad key'));
  assert.strictEqual(f.fields.find((x) => x.key === 'hobby').type, 'text');
});

test('validateSubmission maps columns and extra answers, rejects bad input', () => {
  const err = (d) => Object.assign(new Error('bad'), { details: d });
  const ok = validateSubmission(DEFAULT_DONOR_FORM, {
    full_name: 'Asha', district: 'pithoragarh', area: 'Gangolihat', blood_group: 'O-', mobile: '+919812345678', age: '30', available: 'no', consent: true, share_phone: false,
  }, err);
  assert.deepStrictEqual(ok.columns.mobile, '9812345678');
  assert.strictEqual(ok.columns.available, false);
  assert.strictEqual(ok.extra.age, 30);
  assert.throws(() => validateSubmission(DEFAULT_DONOR_FORM, { full_name: 'A', district: 'x', blood_group: 'C+', mobile: '123', age: 12, available: 'maybe' }, err), (e) => {
    for (const k of ['full_name', 'district', 'blood_group', 'mobile', 'age', 'available', 'consent']) assert.ok(e.details[k], k);
    assert.ok(e.details.mobile.hi && e.details.mobile.en, 'bilingual messages');
    return true;
  });
});

// Schema creation + first-run seeding. Idempotent: safe to call on every cold start.
const { getDb } = require('./db');
const seed = require('./seed');

const SCHEMA_VERSION = '5';

const DDL = [
  `CREATE TABLE IF NOT EXISTS settings (
     key TEXT PRIMARY KEY,
     value JSONB NOT NULL,
     updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE TABLE IF NOT EXISTS articles (
     id SERIAL PRIMARY KEY,
     slug TEXT NOT NULL UNIQUE,
     title_hi TEXT NOT NULL DEFAULT '',
     title_en TEXT NOT NULL DEFAULT '',
     summary_hi TEXT NOT NULL DEFAULT '',
     summary_en TEXT NOT NULL DEFAULT '',
     content_hi TEXT NOT NULL DEFAULT '',
     content_en TEXT NOT NULL DEFAULT '',
     category TEXT NOT NULL,
     district TEXT,
     image_url TEXT NOT NULL DEFAULT '',
     author_hi TEXT NOT NULL DEFAULT 'सोर समाचार डेस्क',
     author_en TEXT NOT NULL DEFAULT 'Soar Samachar Desk',
     tags JSONB NOT NULL DEFAULT '[]'::jsonb,
     is_breaking BOOLEAN NOT NULL DEFAULT false,
     is_featured BOOLEAN NOT NULL DEFAULT false,
     is_published BOOLEAN NOT NULL DEFAULT true,
     seo_title TEXT NOT NULL DEFAULT '',
     seo_description TEXT NOT NULL DEFAULT '',
     views INTEGER NOT NULL DEFAULT 0,
     published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS articles_cat_idx ON articles (category, published_at DESC)`,
  `CREATE INDEX IF NOT EXISTS articles_district_idx ON articles (district, published_at DESC)`,
  `CREATE TABLE IF NOT EXISTS breaking_news (
     id SERIAL PRIMARY KEY,
     text_hi TEXT NOT NULL DEFAULT '',
     text_en TEXT NOT NULL DEFAULT '',
     article_id INTEGER REFERENCES articles(id) ON DELETE SET NULL,
     link_url TEXT NOT NULL DEFAULT '',
     is_active BOOLEAN NOT NULL DEFAULT true,
     sort_order INTEGER NOT NULL DEFAULT 0,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE TABLE IF NOT EXISTS shows (
     slug TEXT PRIMARY KEY,
     name_hi TEXT NOT NULL,
     name_en TEXT NOT NULL,
     tagline_hi TEXT NOT NULL DEFAULT '',
     tagline_en TEXT NOT NULL DEFAULT '',
     description_hi TEXT NOT NULL DEFAULT '',
     description_en TEXT NOT NULL DEFAULT '',
     image_url TEXT NOT NULL DEFAULT '',
     youtube_playlist_url TEXT NOT NULL DEFAULT '',
     sort_order INTEGER NOT NULL DEFAULT 0,
     updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE TABLE IF NOT EXISTS episodes (
     id SERIAL PRIMARY KEY,
     show_slug TEXT NOT NULL REFERENCES shows(slug) ON DELETE CASCADE,
     slug TEXT NOT NULL,
     episode_number INTEGER,
     title_hi TEXT NOT NULL DEFAULT '',
     title_en TEXT NOT NULL DEFAULT '',
     description_hi TEXT NOT NULL DEFAULT '',
     description_en TEXT NOT NULL DEFAULT '',
     article_hi TEXT NOT NULL DEFAULT '',
     article_en TEXT NOT NULL DEFAULT '',
     youtube_url TEXT NOT NULL DEFAULT '',
     youtube_id TEXT NOT NULL DEFAULT '',
     thumbnail_url TEXT NOT NULL DEFAULT '',
     episode_date TEXT NOT NULL DEFAULT '',
     is_published BOOLEAN NOT NULL DEFAULT true,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     UNIQUE (show_slug, slug)
   )`,
  `CREATE TABLE IF NOT EXISTS videos (
     id SERIAL PRIMARY KEY,
     youtube_url TEXT NOT NULL,
     youtube_id TEXT NOT NULL,
     title_hi TEXT NOT NULL DEFAULT '',
     title_en TEXT NOT NULL DEFAULT '',
     thumbnail_url TEXT NOT NULL DEFAULT '',
     is_active BOOLEAN NOT NULL DEFAULT true,
     sort_order INTEGER NOT NULL DEFAULT 0,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE TABLE IF NOT EXISTS quotes (
     id SERIAL PRIMARY KEY,
     text_hi TEXT NOT NULL DEFAULT '',
     text_en TEXT NOT NULL DEFAULT '',
     author_hi TEXT NOT NULL DEFAULT '',
     author_en TEXT NOT NULL DEFAULT '',
     show_on TEXT NOT NULL DEFAULT '',
     is_active BOOLEAN NOT NULL DEFAULT true,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE TABLE IF NOT EXISTS donors (
     id SERIAL PRIMARY KEY,
     full_name TEXT NOT NULL,
     blood_group TEXT NOT NULL,
     district TEXT NOT NULL,
     area TEXT NOT NULL DEFAULT '',
     mobile TEXT NOT NULL,
     available BOOLEAN NOT NULL DEFAULT true,
     share_phone BOOLEAN NOT NULL DEFAULT false,
     consent BOOLEAN NOT NULL DEFAULT false,
     status TEXT NOT NULL DEFAULT 'pending',
     is_active BOOLEAN NOT NULL DEFAULT true,
     notes TEXT NOT NULL DEFAULT '',
     last_donation TEXT NOT NULL DEFAULT '',
     extra JSONB NOT NULL DEFAULT '{}'::jsonb,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS donors_group_idx ON donors (blood_group, district)`,
  `CREATE TABLE IF NOT EXISTS media (
     id SERIAL PRIMARY KEY,
     mime TEXT NOT NULL,
     data TEXT NOT NULL,
     size INTEGER NOT NULL,
     original_name TEXT NOT NULL DEFAULT '',
     created_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  // v2 upgrades (idempotent): bilingual author + custom donor form answers
  `ALTER TABLE articles ADD COLUMN IF NOT EXISTS author_hi TEXT NOT NULL DEFAULT 'सोर समाचार डेस्क'`,
  `ALTER TABLE articles ADD COLUMN IF NOT EXISTS author_en TEXT NOT NULL DEFAULT 'Soar Samachar Desk'`,
  `ALTER TABLE donors ADD COLUMN IF NOT EXISTS extra JSONB NOT NULL DEFAULT '{}'::jsonb`,
  // v3: advertisements (area + paid ads, popup and/or banner)
  `CREATE TABLE IF NOT EXISTS ads (
     id SERIAL PRIMARY KEY,
     title_hi TEXT NOT NULL DEFAULT '',
     title_en TEXT NOT NULL DEFAULT '',
     image_url TEXT NOT NULL DEFAULT '',
     link_url TEXT NOT NULL DEFAULT '',
     ad_type TEXT NOT NULL DEFAULT 'paid',
     area TEXT NOT NULL DEFAULT '',
     advertiser TEXT NOT NULL DEFAULT '',
     phone TEXT NOT NULL DEFAULT '',
     placement TEXT NOT NULL DEFAULT 'both',
     start_date TEXT NOT NULL DEFAULT '',
     end_date TEXT NOT NULL DEFAULT '',
     is_active BOOLEAN NOT NULL DEFAULT true,
     sort_order INTEGER NOT NULL DEFAULT 0,
     clicks INTEGER NOT NULL DEFAULT 0,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  // v4: contact / advertise-with-us messages (spam-protected public form)
  `CREATE TABLE IF NOT EXISTS messages (
     id SERIAL PRIMARY KEY,
     kind TEXT NOT NULL DEFAULT 'contact',
     name TEXT NOT NULL DEFAULT '',
     email TEXT NOT NULL DEFAULT '',
     phone TEXT NOT NULL DEFAULT '',
     subject TEXT NOT NULL DEFAULT '',
     message TEXT NOT NULL DEFAULT '',
     status TEXT NOT NULL DEFAULT 'new',
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  // v4: first-party analytics (aggregated per day, no personal data stored)
  `CREATE TABLE IF NOT EXISTS analytics_daily (
     day DATE NOT NULL,
     path TEXT NOT NULL,
     views INTEGER NOT NULL DEFAULT 0,
     visitors INTEGER NOT NULL DEFAULT 0,
     PRIMARY KEY (day, path)
   )`,
  `CREATE TABLE IF NOT EXISTS analytics_dims (
     day DATE NOT NULL,
     dim TEXT NOT NULL,
     value TEXT NOT NULL,
     n INTEGER NOT NULL DEFAULT 0,
     PRIMARY KEY (day, dim, value)
   )`,
  // v5: top advertisement slider + separate WhatsApp number per ad
  `ALTER TABLE ads ADD COLUMN IF NOT EXISTS top_slider BOOLEAN NOT NULL DEFAULT false`,
  `ALTER TABLE ads ADD COLUMN IF NOT EXISTS whatsapp TEXT NOT NULL DEFAULT ''`,
];

let ready = null;

async function migrate() {
  const db = getDb();
  try {
    const rows = await db.query(`SELECT value FROM settings WHERE key = 'schema_version'`);
    if (rows[0] && String(rows[0].value) === SCHEMA_VERSION) return;
  } catch (e) {
    // settings table missing → create everything below
  }
  for (const stmt of DDL) {
    await db.query(stmt);
  }
  await seed.cleanupDemo(db);
  await seed.run(db);
  await db.query(
    `INSERT INTO settings (key, value) VALUES ('schema_version', $1::jsonb)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
    [JSON.stringify(SCHEMA_VERSION)]
  );
}

function ensureSchema() {
  if (!ready) {
    ready = migrate().catch((err) => {
      ready = null;
      throw err;
    });
  }
  return ready;
}

function resetSchemaCache() {
  ready = null;
}

module.exports = { ensureSchema, resetSchemaCache, SCHEMA_VERSION };

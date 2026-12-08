// First-run structural content (Soar Special shows + a few quotes). No demo news and no stock images:
// the admin adds every story and photo. Only inserted into empty tables, so admin edits are never overwritten.
const DESK_HI = 'सोर समाचार डेस्क';
const DESK_EN = 'Soar Samachar Desk';

// Slugs of the demo stories older versions inserted on first run. They (and every stock demo photo)
// are removed by cleanupDemo() so the admin starts with a clean site and adds real images + content.
const DEMO_SLUGS = [
  'uttarakhand-new-governor-journey-from-doctor-to-raj-bhavan',
  'cm-orders-time-bound-redressal-of-public-grievances',
  'pithoragarh-adventure-tourism-paragliding-festival',
  'pithoragarh-district-hospital-new-icu-ward',
  'munsiyari-snowfall-tourists-arrive',
  'haridwar-ganga-ghats-cleanliness-drive',
  'nainital-lake-water-level-monitoring',
  'almora-bal-mithai-gi-tag-push',
  'chamoli-char-dham-road-work-review',
  'national-digital-public-infrastructure-rural-india',
  'national-monsoon-session-key-bills',
  'national-cricket-team-series-win',
  'explainer-why-himalayan-glaciers-matter',
  'aapki-kalam-migration-from-hills',
];

const SHOWS = [
  {
    slug: 'the-social-desk', sort: 1,
    name_hi: 'द सोशल डेस्क', name_en: 'The Social Desk',
    tagline_hi: 'समाज के मुद्दे, जनता की आवाज़', tagline_en: 'Social issues, people\'s voices',
    description_hi: 'समाज से जुड़े मुद्दों, जनसरोकारों और आम लोगों की कहानियों पर विशेष कार्यक्रम।',
    description_en: 'A special programme on social issues, public concerns and the stories of ordinary people.',
  },
  {
    slug: 'wardat', sort: 2,
    name_hi: 'वारदात', name_en: 'Wardat',
    tagline_hi: 'अपराध की हर परत', tagline_en: 'Every layer of crime',
    description_hi: 'अपराध की बड़ी घटनाओं की पड़ताल और उनके पीछे की सच्चाई।',
    description_en: 'Investigations into major crimes and the truth behind them.',
  },
  {
    slug: 'siyasatnama', sort: 3,
    name_hi: 'सियासतनामा', name_en: 'Siyasatnama',
    tagline_hi: 'राजनीति का पूरा हिसाब', tagline_en: 'The full account of politics',
    description_hi: 'उत्तराखंड और देश की राजनीति का गहन विश्लेषण।',
    description_en: 'In-depth analysis of the politics of Uttarakhand and the nation.',
  },
  {
    slug: 'dewal', sort: 4,
    name_hi: 'देवाल (लोक कहानियाँ)', name_en: 'Dewal (Folk Tales)',
    tagline_hi: 'पहाड़ की लोक कथाएँ', tagline_en: 'Folk tales of the hills',
    description_hi: 'कुमाऊँ और गढ़वाल की लोक कथाएँ, परंपराएँ और विरासत।',
    description_en: 'Folk tales, traditions and heritage of Kumaon and Garhwal.',
  },
];

const QUOTES = [
  { text_hi: 'उठो, जागो और तब तक मत रुको जब तक लक्ष्य प्राप्त न हो जाए।', text_en: 'Arise, awake, and stop not till the goal is reached.', author_hi: 'स्वामी विवेकानंद', author_en: 'Swami Vivekananda' },
  { text_hi: 'सपने देखो, सपने देखो, सपने देखो। सपने विचारों में बदलते हैं और विचार कर्म में।', text_en: 'Dream, dream, dream. Dreams transform into thoughts and thoughts result in action.', author_hi: 'डॉ. ए.पी.जे. अब्दुल कलाम', author_en: 'Dr. A.P.J. Abdul Kalam' },
  { text_hi: 'सिर्फ खड़े होकर पानी को देखते रहने से आप समुद्र पार नहीं कर सकते।', text_en: "You can't cross the sea merely by standing and staring at the water.", author_hi: 'रवीन्द्रनाथ टैगोर', author_en: 'Rabindranath Tagore' },
  { text_hi: 'बुरा जो देखन मैं चला, बुरा न मिलिया कोय। जो दिल खोजा आपना, मुझसे बुरा न कोय॥', text_en: 'I went looking for the wicked and found none; when I searched my own heart, I found none worse than me.', author_hi: 'संत कबीर', author_en: 'Sant Kabir' },
  { text_hi: 'सत्य किसी न्यायपूर्ण उद्देश्य को कभी हानि नहीं पहुँचाता।', text_en: 'Truth never damages a cause that is just.', author_hi: 'महात्मा गांधी', author_en: 'Mahatma Gandhi' },
];

async function isEmpty(db, table) {
  const rows = await db.query(`SELECT count(*)::int AS n FROM ${table}`);
  return rows[0].n === 0;
}

/** Remove the old demo stories (with their breaking items) and every stock demo image. Idempotent. */
async function cleanupDemo(db) {
  const stock = 'https://images.unsplash.com/%';
  await db.query(
    `DELETE FROM breaking_news WHERE article_id IN
       (SELECT id FROM articles WHERE slug = ANY($1::text[]) AND image_url LIKE $2)`,
    [DEMO_SLUGS, stock]
  );
  await db.query('DELETE FROM articles WHERE slug = ANY($1::text[]) AND image_url LIKE $2', [DEMO_SLUGS, stock]);
  await db.query("UPDATE articles SET image_url = '' WHERE image_url LIKE $1", [stock]);
  await db.query("UPDATE shows SET image_url = '' WHERE image_url LIKE $1", [stock]);
}

async function run(db) {
  if (await isEmpty(db, 'shows')) {
    for (const s of SHOWS) {
      await db.query(
        `INSERT INTO shows (slug, name_hi, name_en, tagline_hi, tagline_en, description_hi, description_en, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT (slug) DO NOTHING`,
        [s.slug, s.name_hi, s.name_en, s.tagline_hi, s.tagline_en, s.description_hi, s.description_en, s.sort]
      );
    }
  }
  if (await isEmpty(db, 'quotes')) {
    for (const q of QUOTES) {
      await db.query(
        `INSERT INTO quotes (text_hi, text_en, author_hi, author_en) VALUES ($1,$2,$3,$4)`,
        [q.text_hi, q.text_en, q.author_hi, q.author_en]
      );
    }
  }
}

module.exports = { run, cleanupDemo, DEMO_SLUGS, SHOWS, QUOTES, DESK_HI, DESK_EN };

// Search-engine, social-preview and AI-answer-engine output (SEO · AEO · GEO):
//  - prerender(): a small server-rendered HTML page (meta tags, Open Graph cover image, JSON-LD and the
//    readable text) served to link-preview bots and AI crawlers, which do not run JavaScript.
//  - robots.txt, sitemap.xml, news-sitemap.xml (Google News) and llms.txt.
const C = require('./constants');
const U = require('./util');
const { parseBlocks, plainText } = require('./content');

const e = U.escapeXml;

const CATEGORY_NAMES = {
  national: ['राष्ट्रीय खबरें', 'National News'],
  uttarakhand: ['उत्तराखंड की खबरें', 'Uttarakhand News'],
  pithoragarh: ['पिथौरागढ़ की खबरें', 'Pithoragarh News'],
  'aapki-kalam': ['आपकी कलम', 'Your Pen'],
  explainer: ['एक्सप्लेनर', 'Explainer'],
  health: ['हेल्थ', 'Health'],
  sanskriti: ['संस्कृति', 'Culture'],
  mandir: ['मंदिर', 'Temples'],
  'paryatan-sthal': ['अन्य पर्यटन स्थल', 'Other Tourist Places'],
};
const DISTRICT_NAMES = {
  pithoragarh: ['पिथौरागढ़', 'Pithoragarh'], dehradun: ['देहरादून', 'Dehradun'], haridwar: ['हरिद्वार', 'Haridwar'],
  'udham-singh-nagar': ['ऊधम सिंह नगर', 'Udham Singh Nagar'], nainital: ['नैनीताल', 'Nainital'], almora: ['अल्मोड़ा', 'Almora'],
  bageshwar: ['बागेश्वर', 'Bageshwar'], champawat: ['चंपावत', 'Champawat'], 'pauri-garhwal': ['पौड़ी गढ़वाल', 'Pauri Garhwal'],
  'tehri-garhwal': ['टिहरी गढ़वाल', 'Tehri Garhwal'], uttarkashi: ['उत्तरकाशी', 'Uttarkashi'], chamoli: ['चमोली', 'Chamoli'],
  rudraprayag: ['रुद्रप्रयाग', 'Rudraprayag'],
};
const STATIC_PAGES = {
  '/about-us': ['हमारे बारे में', 'About Us'],
  '/contact-us': ['संपर्क करें', 'Contact Us'],
  '/advertise-with-us': ['हमारे साथ विज्ञापन करें', 'Advertise with Us'],
  '/privacy-policy': ['गोपनीयता नीति', 'Privacy Policy'],
  '/terms-conditions': ['नियम और शर्तें', 'Terms & Conditions'],
  '/disclaimer': ['अस्वीकरण', 'Disclaimer'],
  '/blood-donors': ['रक्तदाता अभियान', 'Blood Donor Initiative'],
  '/aaj-ka-vichar': ['आज का विचार', 'Thought of the Day'],
  '/soar-special': ['सोर स्पेशल', 'Soar Special'],
};

/** Link-preview bots and AI crawlers that do not execute JavaScript. (Googlebot renders JS and gets the app.) */
const BOT_UA = /facebookexternalhit|facebookcatalog|Facebot|meta-externalagent|Twitterbot|LinkedInBot|WhatsApp|TelegramBot|Slackbot|Discordbot|Pinterest|redditbot|SkypeUriPreview|vkShare|Embedly|Iframely|Applebot|bingbot|DuckDuckBot|YandexBot|GPTBot|OAI-SearchBot|ChatGPT-User|ClaudeBot|Claude-User|Claude-SearchBot|anthropic-ai|PerplexityBot|Perplexity-User|CCBot|Amazonbot|cohere-ai|YouBot|Google-Extended/i;
const isBot = (ua) => BOT_UA.test(String(ua || ''));

function baseUrl(settings, req) {
  const host = req && (req.headers['x-forwarded-host'] || req.headers.host);
  const fromSettings = String(settings.siteUrl || '').replace(/\/$/, '');
  if (fromSettings) return fromSettings;
  return host ? `https://${host}` : '';
}
const abs = (base, url) => (!url ? '' : /^https?:\/\//.test(url) ? url : `${base}${url.startsWith('/') ? '' : '/'}${url}`);
const clip = (s, n) => {
  const t = String(s || '').replace(/\s+/g, ' ').trim();
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t;
};
const jsonLdTag = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;

function organizationLd(settings, base) {
  const sameAs = [settings.facebookUrl, settings.youtubeUrl, settings.instagramUrl, settings.twitterUrl, settings.whatsappUrl].filter(Boolean);
  return {
    '@type': 'NewsMediaOrganization',
    '@id': `${base}/#organization`,
    name: settings.siteNameEn,
    alternateName: settings.siteNameHi,
    url: `${base}/`,
    logo: { '@type': 'ImageObject', url: abs(base, settings.logoUrl || '/logo.png') },
    slogan: settings.taglineHi,
    email: settings.contactEmail || undefined,
    telephone: settings.contactPhone || undefined,
    address: { '@type': 'PostalAddress', addressLocality: 'Pithoragarh', addressRegion: 'Uttarakhand', addressCountry: 'IN' },
    areaServed: ['Pithoragarh', 'Uttarakhand', 'India'],
    sameAs,
  };
}

function websiteLd(settings, base) {
  return {
    '@type': 'WebSite',
    '@id': `${base}/#website`,
    url: `${base}/`,
    name: settings.siteNameEn,
    alternateName: settings.siteNameHi,
    inLanguage: ['hi-IN', 'en-IN'],
    publisher: { '@id': `${base}/#organization` },
    potentialAction: { '@type': 'SearchAction', target: `${base}/search?q={search_term_string}`, 'query-input': 'required name=search_term_string' },
  };
}

function articleLd(a, settings, base, url, image) {
  return {
    '@type': 'NewsArticle',
    headline: clip(a.title_hi || a.title_en, 110),
    alternativeHeadline: a.title_en && a.title_hi ? clip(a.title_en, 110) : undefined,
    description: clip(a.seo_description || a.summary_hi || a.summary_en, 300),
    image: [image],
    datePublished: new Date(a.published_at).toISOString(),
    dateModified: new Date(a.updated_at || a.published_at).toISOString(),
    inLanguage: a.title_hi ? 'hi-IN' : 'en-IN',
    articleSection: (CATEGORY_NAMES[a.category] || [])[1],
    keywords: Array.isArray(a.tags) ? a.tags.join(', ') : undefined,
    author: { '@type': 'Person', name: a.author_hi || a.author_en || settings.siteNameEn },
    publisher: { '@id': `${base}/#organization` },
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', '.summary'] },
  };
}

function breadcrumbLd(items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: it.url })),
  };
}

const LIST_SQL = `SELECT slug, title_hi, title_en, summary_hi, summary_en, published_at FROM articles WHERE is_published`;

/** Resolve page data for a site path → { title, description, image, type, body, ld[], list[] }. */
async function describePath(db, settings, base, path) {
  const site = settings.siteNameHi || 'सोर समाचार';
  const out = {
    title: settings.seoTitle || `${settings.siteNameEn} (${site})`,
    description: settings.seoDescription,
    image: abs(base, settings.ogImageUrl || '/og-cover.jpg'),
    imageAlt: `${settings.siteNameEn} – ${settings.taglineHi}`,
    type: 'website',
    heading: `${site} – ${settings.taglineHi}`,
    body: [],
    ld: [],
    list: null,
    status: 200,
  };
  const crumbs = [{ name: site, url: `${base}/` }];
  let m;

  if ((m = path.match(/^\/news\/([^/]+)$/))) {
    const key = decodeURIComponent(m[1]);
    const rows = await db.query('SELECT * FROM articles WHERE (slug = $1 OR id::text = $1) AND is_published = true', [key]);
    if (!rows.length) return { ...out, status: 404, title: 'Not found', heading: 'Not found' };
    const a = rows[0];
    const url = `${base}/news/${encodeURIComponent(a.slug)}`;
    const text = plainText(a.content_hi || a.content_en);
    out.title = a.seo_title || a.title_hi || a.title_en;
    out.heading = a.title_hi || a.title_en;
    out.description = clip(a.seo_description || a.summary_hi || a.summary_en || text, 300);
    out.image = abs(base, a.image_url) || out.image;
    out.imageAlt = out.heading;
    out.type = 'article';
    out.published = new Date(a.published_at).toISOString();
    out.modified = new Date(a.updated_at || a.published_at).toISOString();
    out.section = (CATEGORY_NAMES[a.category] || [])[0];
    out.tags = Array.isArray(a.tags) ? a.tags : [];
    out.summary = a.summary_hi || a.summary_en;
    out.author = a.author_hi || a.author_en;
    out.body = parseBlocks(a.content_hi || a.content_en)
      .map((b) => (b.type === 'p' ? b : b.type === 'image' ? { type: 'image', src: abs(base, b.src), caption: b.caption } : b))
      .filter((b) => b.type !== 'invalid');
    const cat = CATEGORY_NAMES[a.category];
    if (cat) crumbs.push({ name: cat[0], url: `${base}${a.category === 'uttarakhand' || a.category === 'pithoragarh' ? `/${a.category}` : `/category/${a.category}`}` });
    crumbs.push({ name: out.heading, url });
    out.ld.push(articleLd(a, settings, base, url, out.image));
    out.list = await db.query(`${LIST_SQL} AND id <> $1 AND category = $2 ORDER BY published_at DESC LIMIT 6`, [a.id, a.category]);
  } else if ((m = path.match(/^\/category\/([\w-]+)$/)) || (m = path.match(/^\/(uttarakhand|pithoragarh)$/))) {
    const slug = m[1];
    const name = CATEGORY_NAMES[slug];
    if (!name) return { ...out, status: 404 };
    out.title = `${name[0]} (${name[1]})`;
    out.heading = name[0];
    out.description = `${name[0]} – ${settings.siteNameHi} पर ${name[0]} की ताज़ा और प्रामाणिक खबरें। Latest ${name[1]} from ${settings.siteNameEn}.`;
    crumbs.push({ name: name[0], url: `${base}${path}` });
    out.list = await db.query(`${LIST_SQL} AND category = $1 ORDER BY published_at DESC LIMIT 30`, [slug]);
  } else if (path === '/paryatan') {
    out.title = 'पर्यटन – मंदिर व पर्यटन स्थल (Tourism)';
    out.heading = 'पर्यटन';
    out.description = `पिथौरागढ़ व उत्तराखंड के मंदिर और पर्यटन स्थल – ${settings.siteNameHi}। Temples and tourist places of Pithoragarh and Uttarakhand.`;
    crumbs.push({ name: 'पर्यटन', url: `${base}${path}` });
    out.list = await db.query(`${LIST_SQL} AND category = ANY($1::text[]) ORDER BY published_at DESC LIMIT 30`, [C.TOURISM]);
  } else if ((m = path.match(/^\/uttarakhand\/([\w-]+)$/))) {
    const d = DISTRICT_NAMES[m[1]];
    if (!d) return { ...out, status: 404 };
    out.title = `${d[0]} समाचार (${d[1]} News)`;
    out.heading = `${d[0]} की खबरें`;
    out.description = `${d[0]} (${d[1]}, Uttarakhand) की ताज़ा खबरें – ${settings.siteNameHi}.`;
    crumbs.push({ name: 'उत्तराखंड', url: `${base}/uttarakhand` }, { name: d[0], url: `${base}${path}` });
    out.list = await db.query(`${LIST_SQL} AND district = $1 ORDER BY published_at DESC LIMIT 30`, [m[1]]);
  } else if ((m = path.match(/^\/soar-special\/([\w-]+)\/([^/]+)$/))) {
    const rows = await db.query('SELECT * FROM episodes WHERE show_slug = $1 AND slug = $2 AND is_published', [m[1], decodeURIComponent(m[2])]);
    if (!rows.length) return { ...out, status: 404 };
    const ep = rows[0];
    out.title = ep.title_hi || ep.title_en;
    out.heading = out.title;
    out.description = clip(ep.description_hi || ep.description_en || plainText(ep.article_hi || ep.article_en), 300);
    out.image = abs(base, ep.thumbnail_url) || (ep.youtube_id ? U.ytThumb(ep.youtube_id) : out.image);
    out.type = 'video.episode';
    out.body = [{ type: 'youtube', id: ep.youtube_id, caption: '' }, ...parseBlocks(ep.article_hi || ep.article_en).filter((b) => b.type === 'p')];
    crumbs.push({ name: 'सोर स्पेशल', url: `${base}/soar-special` }, { name: out.heading, url: `${base}${path}` });
    if (ep.youtube_id) {
      out.ld.push({
        '@type': 'VideoObject', name: out.title, description: out.description || out.title, thumbnailUrl: [U.ytThumb(ep.youtube_id)],
        uploadDate: new Date(ep.created_at).toISOString(), embedUrl: `https://www.youtube.com/embed/${ep.youtube_id}`, publisher: { '@id': `${base}/#organization` },
      });
    }
  } else if ((m = path.match(/^\/soar-special\/([\w-]+)$/))) {
    const rows = await db.query('SELECT * FROM shows WHERE slug = $1', [m[1]]);
    if (!rows.length) return { ...out, status: 404 };
    const s = rows[0];
    out.title = `${s.name_hi} – सोर स्पेशल`;
    out.heading = s.name_hi;
    out.description = s.description_hi || s.description_en || out.description;
    out.image = abs(base, s.image_url) || out.image;
    crumbs.push({ name: 'सोर स्पेशल', url: `${base}/soar-special` }, { name: s.name_hi, url: `${base}${path}` });
  } else if (STATIC_PAGES[path]) {
    const [hiName, enName] = STATIC_PAGES[path];
    out.title = `${hiName} (${enName})`;
    out.heading = hiName;
    if (path === '/about-us') out.body = [{ type: 'p', text: settings.aboutHi }, { type: 'p', text: settings.aboutEn }];
    out.description = path === '/about-us' ? clip(settings.aboutHi, 300) : `${hiName} – ${settings.siteNameHi} (${settings.siteNameEn}).`;
    crumbs.push({ name: hiName, url: `${base}${path}` });
  } else if (path === '/' || path === '') {
    out.list = await db.query(`${LIST_SQL} ORDER BY published_at DESC LIMIT 30`);
    out.body = [{ type: 'p', text: settings.aboutHi }, { type: 'p', text: settings.aboutEn }];
  }

  out.ld.unshift(organizationLd(settings, base), websiteLd(settings, base));
  if (crumbs.length > 1) out.ld.push(breadcrumbLd(crumbs));
  return out;
}

/** Full HTML for a bot. `redirect` (share links only) forwards real readers to the article. */
function renderPage(settings, base, path, d, { redirect } = {}) {
  const siteEn = settings.siteNameEn || 'Soar Samachar';
  const fullTitle = path === '/' ? d.title : `${d.title} | ${siteEn}`;
  const url = `${base}${path === '/' ? '/' : path}`;
  const desc = clip(d.description, 300);
  const nav = [
    ['/', 'होम'], ['/category/national', 'राष्ट्रीय'], ['/uttarakhand', 'उत्तराखंड'], ['/pithoragarh', 'पिथौरागढ़'],
    ['/category/health', 'हेल्थ'], ['/category/sanskriti', 'संस्कृति'], ['/category/aapki-kalam', 'आपकी कलम'],
    ['/category/explainer', 'एक्सप्लेनर'], ['/paryatan', 'पर्यटन'], ['/soar-special', 'सोर स्पेशल'], ['/blood-donors', 'रक्तदाता अभियान'],
  ];
  const body = d.body.map((b) => {
    if (b.type === 'image') return `<figure><img src="${e(b.src)}" alt="${e(b.caption || d.heading)}">${b.caption ? `<figcaption>${e(b.caption)}</figcaption>` : ''}</figure>`;
    if (b.type === 'youtube') return `<p><a href="https://www.youtube.com/watch?v=${e(b.id)}">▶ YouTube video</a></p>`;
    return b.text ? `<p>${e(b.text)}</p>` : '';
  }).join('\n');
  const list = (d.list || []).map((a) => `<li><a href="${e(`${base}/news/${encodeURIComponent(a.slug)}`)}">${e(a.title_hi || a.title_en)}</a>${a.summary_hi || a.summary_en ? ` – ${e(clip(a.summary_hi || a.summary_en, 160))}` : ''}</li>`).join('\n');
  const verify = [
    settings.googleSiteVerification && `<meta name="google-site-verification" content="${e(settings.googleSiteVerification)}">`,
    settings.bingSiteVerification && `<meta name="msvalidate.01" content="${e(settings.bingSiteVerification)}">`,
  ].filter(Boolean).join('');
  const articleMeta = d.type === 'article'
    ? `<meta property="article:published_time" content="${e(d.published)}"><meta property="article:modified_time" content="${e(d.modified)}">${d.section ? `<meta property="article:section" content="${e(d.section)}">` : ''}${(d.tags || []).map((t) => `<meta property="article:tag" content="${e(t)}">`).join('')}`
    : '';
  return `<!DOCTYPE html><html lang="hi"><head><meta charset="utf-8">
<title>${e(fullTitle)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="${e(desc)}">
${settings.seoKeywords ? `<meta name="keywords" content="${e(settings.seoKeywords)}">` : ''}
<meta name="robots" content="${d.status === 404 ? 'noindex' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'}">
<link rel="canonical" href="${e(url)}">
<link rel="icon" href="${e(abs(base, settings.logoUrl || '/logo.png'))}">
<meta property="og:type" content="${e(d.type)}"><meta property="og:site_name" content="${e(`${siteEn} (${settings.siteNameHi})`)}">
<meta property="og:locale" content="hi_IN"><meta property="og:locale:alternate" content="en_IN">
<meta property="og:title" content="${e(d.title)}"><meta property="og:description" content="${e(desc)}">
<meta property="og:url" content="${e(url)}">
<meta property="og:image" content="${e(d.image)}"><meta property="og:image:secure_url" content="${e(d.image)}">
<meta property="og:image:alt" content="${e(d.imageAlt || d.title)}">
${d.image.endsWith('/og-cover.jpg') ? '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:type" content="image/jpeg">' : ''}
${articleMeta}
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${e(d.title)}">
<meta name="twitter:description" content="${e(desc)}"><meta name="twitter:image" content="${e(d.image)}">
${verify}
${jsonLdTag({ '@context': 'https://schema.org', '@graph': d.ld })}
${redirect ? `<meta http-equiv="refresh" content="0;url=${e(url)}">` : ''}
</head><body>
<header><a href="${e(`${base}/`)}"><img src="${e(abs(base, settings.logoUrl || '/logo.png'))}" alt="${e(siteEn)} logo" width="64" height="64"> ${e(settings.siteNameHi)} – ${e(settings.taglineHi)}</a>
<nav>${nav.map(([p, n]) => `<a href="${e(base + p)}">${e(n)}</a>`).join(' · ')}</nav></header>
<main><article>
<h1>${e(d.heading)}</h1>
${d.summary ? `<p class="summary"><strong>${e(d.summary)}</strong></p>` : ''}
${d.author ? `<p>${e(d.author)}${d.published ? ` · <time datetime="${e(d.published)}">${e(d.published.slice(0, 10))}</time>` : ''}</p>` : ''}
${d.type === 'article' && d.image ? `<img src="${e(d.image)}" alt="${e(d.heading)}">` : ''}
${body}
</article>
${list ? `<section><h2>ताज़ा खबरें</h2><ul>${list}</ul></section>` : ''}
</main>
<footer><p>${e(settings.siteNameEn)} (${e(settings.siteNameHi)}) · ${e(settings.addressHi || '')} · ${e(settings.contactEmail || '')} · ${e(settings.contactPhone || '')}</p></footer>
${redirect ? `<script>location.replace(${JSON.stringify(url).replace(/</g, '\\u003c')})</script>` : ''}
</body></html>`;
}

async function prerender(db, settings, req, path, opts) {
  const base = baseUrl(settings, req);
  const clean = (`/${String(path || '/').replace(/^\/+/, '')}`).replace(/[?#].*$/, '').replace(/(.)\/+$/, '$1');
  const d = await describePath(db, settings, base, clean);
  return {
    __raw: renderPage(settings, base, clean, d, opts),
    status: d.status,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=600' },
  };
}

function robots(settings, req) {
  const base = baseUrl(settings, req);
  const ai = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended', 'Applebot-Extended', 'CCBot', 'Bingbot'];
  const txt = `# ${settings.siteNameEn} (${settings.siteNameHi})
User-agent: *
Allow: /
Allow: /api/media/
Allow: /api/share/
Disallow: /admin
Disallow: /api/

# Search & AI answer engines are welcome to read and cite our news (GEO / AEO)
${ai.map((b) => `User-agent: ${b}\nAllow: /\nDisallow: /admin\n`).join('\n')}
Sitemap: ${base}/sitemap.xml
Sitemap: ${base}/news-sitemap.xml
`;
  return { __raw: txt, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } };
}

async function sitemap(db, settings, req) {
  const base = baseUrl(settings, req);
  const urls = [
    ['/', 'hourly', '1.0'], ['/category/national', 'hourly', '0.9'], ['/uttarakhand', 'hourly', '0.9'],
    ['/pithoragarh', 'hourly', '0.9'], ['/category/health', 'daily', '0.8'], ['/category/sanskriti', 'daily', '0.8'],
    ['/category/aapki-kalam', 'daily', '0.7'], ['/category/explainer', 'daily', '0.7'],
    ['/paryatan', 'daily', '0.7'], ['/category/mandir', 'weekly', '0.6'], ['/category/paryatan-sthal', 'weekly', '0.6'],
    ['/soar-special', 'daily', '0.8'], ['/blood-donors', 'weekly', '0.8'], ['/aaj-ka-vichar', 'daily', '0.5'], ['/about-us', 'monthly', '0.4'],
    ['/contact-us', 'monthly', '0.4'], ['/advertise-with-us', 'monthly', '0.4'], ['/privacy-policy', 'yearly', '0.2'],
    ['/terms-conditions', 'yearly', '0.2'], ['/disclaimer', 'yearly', '0.2'],
  ].map(([loc, freq, pr]) => ({ loc, freq, pr }));
  C.UTTARAKHAND_DISTRICTS.forEach((d) => urls.push({ loc: `/uttarakhand/${d}`, freq: 'daily', pr: '0.7' }));
  (await db.query('SELECT slug FROM shows ORDER BY sort_order')).forEach((s) => urls.push({ loc: `/soar-special/${encodeURIComponent(s.slug)}`, freq: 'weekly', pr: '0.7' }));
  const arts = await db.query('SELECT slug, image_url, title_hi, title_en, updated_at FROM articles WHERE is_published ORDER BY published_at DESC LIMIT 5000');
  arts.forEach((a) => urls.push({
    loc: `/news/${encodeURIComponent(a.slug)}`, lastmod: new Date(a.updated_at).toISOString(), freq: 'weekly', pr: '0.6',
    image: a.image_url ? { loc: abs(base, a.image_url), title: a.title_hi || a.title_en } : null,
  }));
  const eps = await db.query('SELECT show_slug, slug, updated_at FROM episodes WHERE is_published LIMIT 5000');
  eps.forEach((x) => urls.push({ loc: `/soar-special/${x.show_slug}/${encodeURIComponent(x.slug)}`, lastmod: new Date(x.updated_at).toISOString(), freq: 'monthly', pr: '0.6' }));
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.map((u) => `  <url><loc>${e(base + u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}<changefreq>${u.freq}</changefreq><priority>${u.pr}</priority>${u.image ? `<image:image><image:loc>${e(u.image.loc)}</image:loc><image:title>${e(u.image.title)}</image:title></image:image>` : ''}</url>`).join('\n')}
</urlset>
`;
  return { __raw: xml, headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=900' } };
}

/** Google News sitemap: stories from the last 48 hours. */
async function newsSitemap(db, settings, req) {
  const base = baseUrl(settings, req);
  const rows = await db.query(
    `SELECT slug, title_hi, title_en, published_at, tags FROM articles
     WHERE is_published AND published_at > now() - interval '48 hours' ORDER BY published_at DESC LIMIT 1000`
  );
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${rows.map((a) => `  <url><loc>${e(`${base}/news/${encodeURIComponent(a.slug)}`)}</loc><news:news><news:publication><news:name>${e(settings.siteNameEn)}</news:name><news:language>${a.title_hi ? 'hi' : 'en'}</news:language></news:publication><news:publication_date>${new Date(a.published_at).toISOString()}</news:publication_date><news:title>${e(a.title_hi || a.title_en)}</news:title>${Array.isArray(a.tags) && a.tags.length ? `<news:keywords>${e(a.tags.join(', '))}</news:keywords>` : ''}</news:news></url>`).join('\n')}
</urlset>
`;
  return { __raw: xml, headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=600' } };
}

/** llms.txt — a plain summary of the site for AI answer engines (GEO). */
async function llmsTxt(db, settings, req) {
  const base = baseUrl(settings, req);
  const latest = await db.query(`${LIST_SQL} ORDER BY published_at DESC LIMIT 40`);
  const txt = `# ${settings.siteNameEn} (${settings.siteNameHi})

> ${settings.taglineHi} — ${settings.aboutEn}

- Based in: ${settings.addressEn || 'Pithoragarh, Uttarakhand, India'}
- Languages: Hindi (default), English
- Contact: ${[settings.contactEmail, settings.contactPhone].filter(Boolean).join(' · ')}
- Registration: ${settings.registrationNumber || ''}

## Sections
${Object.entries(CATEGORY_NAMES).map(([slug, [hiName, enName]]) => `- [${enName} / ${hiName}](${base}${slug === 'uttarakhand' || slug === 'pithoragarh' ? `/${slug}` : `/category/${slug}`})`).join('\n')}
- [Soar Special shows](${base}/soar-special)
- [Blood Donor Initiative / रक्तदाता अभियान](${base}/blood-donors)

## Latest stories
${latest.map((a) => `- [${a.title_hi || a.title_en}](${base}/news/${encodeURIComponent(a.slug)})${a.summary_en || a.summary_hi ? `: ${clip(a.summary_en || a.summary_hi, 200)}` : ''}`).join('\n') || '- (no stories published yet)'}

## Policies
- [About](${base}/about-us) · [Contact](${base}/contact-us) · [Privacy](${base}/privacy-policy) · [Terms](${base}/terms-conditions) · [Disclaimer](${base}/disclaimer)
- Full sitemap: ${base}/sitemap.xml
`;
  return { __raw: txt, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=900' } };
}

/**
 * /.well-known/ard.json — Agent Resource Discovery manifest: tells AI agents where the machine-readable
 * resources of the site are (news sitemaps and the public JSON news API).
 */
async function ardJson(db, settings, req) {
  const base = baseUrl(settings, req);
  let host = 'soarsamachar.vercel.app';
  try {
    host = new URL(base).hostname || host;
  } catch (e) {}
  const urn = (name, kind) => `urn:air:${host}:${name}${kind ? `:${kind}` : ''}`;
  const latest = await db.query('SELECT MAX(published_at) AS at FROM articles WHERE is_published');
  const updatedAt = new Date((latest[0] && latest[0].at) || Date.now()).toISOString();
  const site = `${settings.siteNameEn} (${settings.siteNameHi})`;
  const manifest = {
    publisher: { name: site, url: `${base}/` },
    entries: [
      {
        identifier: urn('news-sitemap', 'sitemap'),
        displayName: `${settings.siteNameEn} – Google News sitemap`,
        description: 'Stories published in the last 48 hours (Hindi / English) from Pithoragarh, Uttarakhand and India.',
        type: 'application/xml',
        url: `${base}/news-sitemap.xml`,
        tags: ['news', 'hindi', 'uttarakhand', 'pithoragarh'],
        updatedAt,
        representativeQueries: ['latest Pithoragarh news', 'Uttarakhand news today in Hindi', 'सोर समाचार ताज़ा खबरें'],
      },
      {
        identifier: urn('sitemap', 'sitemap'),
        displayName: `${settings.siteNameEn} – full sitemap`,
        description: 'Every section, district page, show, episode and story of the site.',
        type: 'application/xml',
        url: `${base}/sitemap.xml`,
        tags: ['sitemap', 'news'],
        updatedAt,
        representativeQueries: ['Soar Samachar sections', 'Uttarakhand district news pages', 'Soar Special shows and episodes'],
      },
      {
        identifier: urn('articles', 'api'),
        displayName: `${settings.siteNameEn} – news API (JSON)`,
        description: 'Public read-only JSON list of published stories. Query: q (search), category, district, page, limit.',
        type: 'application/json',
        url: `${base}/api/articles`,
        tags: ['news', 'api', 'json'],
        capabilities: ['search', 'list'],
        updatedAt,
        representativeQueries: ['search Pithoragarh news', 'Uttarakhand district news JSON', 'health news from Kumaon'],
      },
    ],
  };
  return {
    __raw: JSON.stringify(manifest, null, 2),
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=900', 'Access-Control-Allow-Origin': '*' },
  };
}

module.exports = { prerender, robots, sitemap, newsSitemap, llmsTxt, ardJson, isBot, BOT_UA, baseUrl, CATEGORY_NAMES };

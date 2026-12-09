// Site-wide settings editable from the admin CMS. Stored as one row per key in `settings`.
const { DEFAULT_DONOR_FORM, sanitizeDonorForm } = require('./donorForm');

const DEFAULT_SETTINGS = {
  siteNameEn: 'Soar Samachar',
  siteNameHi: 'सोर समाचार',
  taglineHi: 'खबर वही - जो हो सही',
  taglineEn: 'Only the News That Is True',
  logoUrl: '/logo.png',
  ogImageUrl: '/og-cover.jpg', // cover image shown when a link is shared on WhatsApp / Facebook / X
  siteUrl: 'https://soarsamachar.vercel.app',
  facebookUrl: 'https://www.facebook.com/share/1AV4tkUGCB/',
  youtubeUrl: 'https://www.youtube.com/@SoarSamachar',
  youtubeChannelId: '',
  instagramUrl: '',
  twitterUrl: '',
  whatsappUrl: '',
  contactEmail: 'Soarsamachar@gmail.com',
  contactPhone: '+91 93899 25581',
  bloodHelpline: '',
  addressHi: 'पिथौरागढ़, उत्तराखंड',
  addressEn: 'Pithoragarh, Uttarakhand',
  aboutHi:
    'सोर समाचार पिथौरागढ़ (सोर घाटी) से संचालित एक डिजिटल समाचार मंच है। हमारा लक्ष्य उत्तराखंड, पिथौरागढ़ और देश की सटीक, निष्पक्ष और विश्वसनीय खबरें आप तक पहुँचाना है।',
  aboutEn:
    'Soar Samachar is a digital news platform based in Pithoragarh (Soar Valley). Our mission is to bring you accurate, unbiased and reliable news from Uttarakhand, Pithoragarh and across India.',
  footerHi: 'खबर वही - जो हो सही। पिथौरागढ़, उत्तराखंड और देश की प्रामाणिक खबरें।',
  footerEn: 'Only the news that is true. Trusted news from Pithoragarh, Uttarakhand and India.',
  copyrightText: '© {year} Soar Samachar. All Rights Reserved.',
  registrationNumber: 'UDYAM-UK-09-0009037',
  // Policy pages (empty = built-in text). Blank line = new paragraph, a line starting with "## " = heading.
  privacyHi: '',
  privacyEn: '',
  termsHi: '',
  termsEn: '',
  disclaimerHi: '',
  disclaimerEn: '',
  advertiseHi: '',
  advertiseEn: '',
  gaMeasurementId: '', // optional Google Analytics 4 ID (G-XXXXXXX); built-in analytics always run
  googleSiteVerification: '', // optional Google Search Console HTML-tag token
  bingSiteVerification: '',
  seoKeywords: 'Pithoragarh news, Uttarakhand news, पिथौरागढ़ समाचार, उत्तराखंड समाचार, Soar Samachar, सोर समाचार, Kumaon news, Hindi news',
  seoTitle: 'Soar Samachar (सोर समाचार) – Pithoragarh, Uttarakhand & India News',
  seoDescription:
    'Soar Samachar brings the latest news from Pithoragarh, all 13 districts of Uttarakhand and India, plus Soar Special shows, weather, daily quotes and a blood donor network.',
  weatherDistrict: 'pithoragarh',
  quoteMode: 'auto', // 'auto' (rotate daily) | 'fixed'
  fixedQuoteId: null,
  showBloodDonors: true,
  showWeather: true,
  showQuote: true,
  showLatest: true,
  showPithoragarh: true,
  showUttarakhand: true,
  showSoarSpecial: true,
  showHealth: true,
  showAapkiKalam: true,
  showParyatan: true,
  showSanskriti: true,
  showSocial: true,
  showVideos: true,
  adsEnabled: true,
  adPopupEnabled: true,
  adPopupSeconds: '5',
  adPhone: '+91 93899 25581',
  adWhatsapp: '', // WhatsApp number for advertising enquiries (empty = same as adPhone)
  topSliderSeconds: '3', // top advertisement slider: seconds per slide
  topSliderMax: '3', // top advertisement slider: number of slides
  adContactHi: 'अपने क्षेत्र की खबरें तथा उचित दरों में विज्ञापन ( प्रचार ) हेतु सम्पर्क करें',
  adContactEn: 'For news from your area and advertising (promotion) at reasonable rates, contact',
  donorForm: DEFAULT_DONOR_FORM,
  // Admin overrides for menu items and section titles: { nav_home: { hi: '...', en: '...' }, ... }
  labels: {},
};

const LONG_TEXT_KEYS = new Set(['privacyHi', 'privacyEn', 'termsHi', 'termsEn', 'disclaimerHi', 'disclaimerEn', 'advertiseHi', 'advertiseEn']);

const PRIVATE_KEYS = new Set(['admin_credentials', 'schema_version']);

/** Settings that are links: only https:// (or a site path like /logo.png) is accepted, never javascript: or //host. */
const URL_KEYS = new Set(['logoUrl', 'ogImageUrl', 'siteUrl', 'facebookUrl', 'youtubeUrl', 'instagramUrl', 'twitterUrl', 'whatsappUrl']);
const safeLink = (v, { pathOk = true } = {}) => {
  const s = String(v ?? '').trim();
  if (!s) return '';
  if (/^https:\/\/[^\s"'<>]+$/i.test(s)) return s.slice(0, 500);
  if (pathOk && /^\/(?![/\\])[^\s"'<>]*$/.test(s)) return s.slice(0, 500);
  return null;
};

const LABEL_KEY = /^[A-Za-z][A-Za-z0-9_]{0,40}$/;
function sanitizeLabels(value) {
  const out = {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
  for (const [k, v] of Object.entries(value).slice(0, 300)) {
    if (!LABEL_KEY.test(k) || !v || typeof v !== 'object') continue;
    const hi = String(v.hi ?? '').trim().slice(0, 160);
    const en = String(v.en ?? '').trim().slice(0, 160);
    if (hi || en) out[k] = { hi, en };
  }
  return out;
}

function sanitizeSettings(input) {
  const out = {};
  for (const [key, value] of Object.entries(input || {})) {
    if (!(key in DEFAULT_SETTINGS)) continue;
    const def = DEFAULT_SETTINGS[key];
    if (key === 'donorForm') out[key] = sanitizeDonorForm(value);
    else if (key === 'labels') out[key] = sanitizeLabels(value);
    else if (typeof def === 'boolean') out[key] = !!value;
    else if (key === 'fixedQuoteId') out[key] = value === null || value === '' ? null : Number(value) || null;
    else if (key === 'adPopupSeconds') out[key] = String(Math.min(30, Math.max(1, parseInt(value, 10) || 5)));
    else if (key === 'topSliderSeconds') out[key] = String(Math.min(30, Math.max(2, parseInt(value, 10) || 3)));
    else if (key === 'topSliderMax') out[key] = String(Math.min(10, Math.max(1, parseInt(value, 10) || 3)));
    else if (URL_KEYS.has(key)) {
      const link = safeLink(value, { pathOk: key !== 'siteUrl' });
      if (link === null) {
        const err = new Error(`${key} must be a full https:// link${key === 'siteUrl' ? '' : ' (or a site path like /logo.png)'}`);
        err.field = key;
        throw err;
      }
      out[key] = key === 'siteUrl' ? link.replace(/\/+$/, '') : link;
    }
    else if (key === 'quoteMode') out[key] = value === 'fixed' ? 'fixed' : 'auto';
    else if (key === 'gaMeasurementId') out[key] = /^G-[A-Z0-9]{4,20}$/i.test(String(value || '').trim()) ? String(value).trim().toUpperCase() : '';
    else if (key === 'googleSiteVerification' || key === 'bingSiteVerification') out[key] = String(value || '').trim().replace(/[^\w.-]/g, '').slice(0, 120);
    else if (LONG_TEXT_KEYS.has(key)) out[key] = String(value ?? '').slice(0, 30000);
    else out[key] = String(value ?? '').slice(0, 5000);
  }
  return out;
}

module.exports = { DEFAULT_SETTINGS, PRIVATE_KEYS, sanitizeSettings, sanitizeLabels, safeLink };

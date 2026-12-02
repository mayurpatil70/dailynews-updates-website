// Site-wide settings editable from the admin CMS. Stored as one row per key in `settings`.
const { DEFAULT_DONOR_FORM, sanitizeDonorForm } = require('./donorForm');

const DEFAULT_SETTINGS = {
  siteNameEn: 'Soar Samachar',
  siteNameHi: 'सोर समाचार',
  taglineHi: 'खबर वही - जो हो सही',
  taglineEn: 'Only the News That Is True',
  logoUrl: '/logo.png',
  siteUrl: 'https://soarsamachar.vercel.app',
  facebookUrl: 'https://www.facebook.com/share/1AV4tkUGCB/',
  youtubeUrl: 'https://www.youtube.com/@SoarSamachar',
  youtubeChannelId: '',
  instagramUrl: '',
  twitterUrl: '',
  whatsappUrl: '',
  contactEmail: 'contact@soarsamachar.in',
  contactPhone: '',
  bloodHelpline: '',
  addressHi: 'पिथौरागढ़, उत्तराखंड',
  addressEn: 'Pithoragarh, Uttarakhand',
  aboutHi:
    'सोर समाचार पिथौरागढ़ (सोर घाटी) से संचालित एक डिजिटल समाचार मंच है। हमारा लक्ष्य उत्तराखंड, पिथौरागढ़ और देश की सटीक, निष्पक्ष और विश्वसनीय खबरें आप तक पहुँचाना है।',
  aboutEn:
    'Soar Samachar is a digital news platform based in Pithoragarh (Soar Valley). Our mission is to bring you accurate, unbiased and reliable news from Uttarakhand, Pithoragarh and across India.',
  footerHi: 'खबर वही - जो हो सही। पिथौरागढ़, उत्तराखंड और देश की प्रामाणिक खबरें।',
  footerEn: 'Only the news that is true. Trusted news from Pithoragarh, Uttarakhand and India.',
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
  adsEnabled: true,
  adPopupEnabled: true,
  adPopupSeconds: '5',
  adPhone: '+91 93899 25581',
  adContactHi: 'अपने क्षेत्र की खबरें तथा उचित दरों में विज्ञापन ( प्रचार ) हेतु सम्पर्क करें',
  adContactEn: 'For news from your area and advertising (promotion) at reasonable rates, contact',
  donorForm: DEFAULT_DONOR_FORM,
};

const PRIVATE_KEYS = new Set(['admin_credentials', 'schema_version']);

function sanitizeSettings(input) {
  const out = {};
  for (const [key, value] of Object.entries(input || {})) {
    if (!(key in DEFAULT_SETTINGS)) continue;
    const def = DEFAULT_SETTINGS[key];
    if (key === 'donorForm') out[key] = sanitizeDonorForm(value);
    else if (typeof def === 'boolean') out[key] = !!value;
    else if (key === 'fixedQuoteId') out[key] = value === null || value === '' ? null : Number(value) || null;
    else if (key === 'adPopupSeconds') out[key] = String(Math.min(30, Math.max(1, parseInt(value, 10) || 5)));
    else if (key === 'quoteMode') out[key] = value === 'fixed' ? 'fixed' : 'auto';
    else out[key] = String(value ?? '').slice(0, 5000);
  }
  return out;
}

module.exports = { DEFAULT_SETTINGS, PRIVATE_KEYS, sanitizeSettings };

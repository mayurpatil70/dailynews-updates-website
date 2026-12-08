// Shared site structure (mirrors server/constants.js — kept in sync by a unit test).
export const DISTRICTS = [
  { slug: 'pithoragarh', hi: 'पिथौरागढ़', en: 'Pithoragarh', lat: 29.5829, lon: 80.2182 },
  { slug: 'dehradun', hi: 'देहरादून', en: 'Dehradun', lat: 30.3165, lon: 78.0322 },
  { slug: 'haridwar', hi: 'हरिद्वार', en: 'Haridwar', lat: 29.9457, lon: 78.1642 },
  { slug: 'udham-singh-nagar', hi: 'ऊधम सिंह नगर', en: 'Udham Singh Nagar', lat: 28.9845, lon: 79.4006 },
  { slug: 'nainital', hi: 'नैनीताल', en: 'Nainital', lat: 29.3803, lon: 79.4636 },
  { slug: 'almora', hi: 'अल्मोड़ा', en: 'Almora', lat: 29.5971, lon: 79.6591 },
  { slug: 'bageshwar', hi: 'बागेश्वर', en: 'Bageshwar', lat: 29.8404, lon: 79.7694 },
  { slug: 'champawat', hi: 'चंपावत', en: 'Champawat', lat: 29.3361, lon: 80.091 },
  { slug: 'pauri-garhwal', hi: 'पौड़ी गढ़वाल', en: 'Pauri Garhwal', lat: 30.147, lon: 78.775 },
  { slug: 'tehri-garhwal', hi: 'टिहरी गढ़वाल', en: 'Tehri Garhwal', lat: 30.378, lon: 78.43 },
  { slug: 'uttarkashi', hi: 'उत्तरकाशी', en: 'Uttarkashi', lat: 30.7268, lon: 78.4354 },
  { slug: 'chamoli', hi: 'चमोली', en: 'Chamoli', lat: 30.41, lon: 79.32 },
  { slug: 'rudraprayag', hi: 'रुद्रप्रयाग', en: 'Rudraprayag', lat: 30.2844, lon: 78.9811 },
];

/** The 12 Uttarakhand districts shown under the Uttarakhand menu (Pithoragarh has its own section). */
export const UTTARAKHAND_DISTRICTS = DISTRICTS.filter((d) => d.slug !== 'pithoragarh');

export const CATEGORIES = [
  { slug: 'national', hi: 'राष्ट्रीय', en: 'National', icon: 'bi-flag', path: '/category/national' },
  { slug: 'uttarakhand', hi: 'उत्तराखंड', en: 'Uttarakhand', icon: 'bi-geo-alt', path: '/uttarakhand' },
  { slug: 'pithoragarh', hi: 'पिथौरागढ़', en: 'Pithoragarh', icon: 'bi-pin-map', path: '/pithoragarh' },
  { slug: 'aapki-kalam', hi: 'आपकी कलम', en: 'Your Pen', icon: 'bi-pen', path: '/category/aapki-kalam' },
  { slug: 'explainer', hi: 'एक्सप्लेनर', en: 'Explainer', icon: 'bi-lightbulb', path: '/category/explainer' },
  { slug: 'health', hi: 'हेल्थ', en: 'Health', icon: 'bi-heart-pulse', path: '/category/health' },
  { slug: 'sanskriti', hi: 'संस्कृति', en: 'Culture', icon: 'bi-flower1', path: '/category/sanskriti' },
  { slug: 'mandir', hi: 'मंदिर', en: 'Temples', icon: 'bi-bank', path: '/category/mandir' },
  { slug: 'paryatan-sthal', hi: 'अन्य पर्यटन स्थल', en: 'Other Tourist Places', icon: 'bi-image-alt', path: '/category/paryatan-sthal' },
];

/** पर्यटन (Tourism) groups two categories; /paryatan lists both. */
export const TOURISM = ['mandir', 'paryatan-sthal'];

export const SHOW_META = {
  'the-social-desk': { icon: 'bi-people-fill', color: '#0d6efd' },
  wardat: { icon: 'bi-shield-exclamation', color: '#6f42c1' },
  siyasatnama: { icon: 'bi-bank2', color: '#c8232c' },
  dewal: { icon: 'bi-book-half', color: '#198754' },
};
export const SHOW_SLUGS = Object.keys(SHOW_META);

export const BLOOD_GROUPS = [
  { code: 'A+', slug: 'a-positive', hi: 'ए पॉज़िटिव', en: 'A Positive' },
  { code: 'A-', slug: 'a-negative', hi: 'ए नेगेटिव', en: 'A Negative' },
  { code: 'B+', slug: 'b-positive', hi: 'बी पॉज़िटिव', en: 'B Positive' },
  { code: 'B-', slug: 'b-negative', hi: 'बी नेगेटिव', en: 'B Negative' },
  { code: 'O+', slug: 'o-positive', hi: 'ओ पॉज़िटिव', en: 'O Positive' },
  { code: 'O-', slug: 'o-negative', hi: 'ओ नेगेटिव', en: 'O Negative' },
  { code: 'AB+', slug: 'ab-positive', hi: 'एबी पॉज़िटिव', en: 'AB Positive' },
  { code: 'AB-', slug: 'ab-negative', hi: 'एबी नेगेटिव', en: 'AB Negative' },
];

export const districtBySlug = (slug) => DISTRICTS.find((d) => d.slug === slug);
export const categoryBySlug = (slug) => CATEGORIES.find((c) => c.slug === slug);
export const groupBySlug = (slug) => BLOOD_GROUPS.find((g) => g.slug === slug);
export const groupByCode = (code) => BLOOD_GROUPS.find((g) => g.code === code);

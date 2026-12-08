// Shared helpers: a fetch mock that answers our API routes with fixture data.
export const SETTINGS = {
  siteNameEn: 'Soar Samachar', siteNameHi: 'सोर समाचार', taglineHi: 'खबर वही - जो हो सही', taglineEn: 'Only the News That Is True',
  logoUrl: '/logo.png', facebookUrl: 'https://www.facebook.com/share/1AV4tkUGCB/', youtubeUrl: 'https://www.youtube.com/@SoarSamachar',
  weatherDistrict: 'pithoragarh', showWeather: true, showQuote: true, showBloodDonors: true,
  donorForm: {
    title_hi: 'रक्तदाता पंजीकरण फॉर्म', title_en: 'Blood Donor Registration Form', subtitle_hi: '', subtitle_en: '',
    fields: [
      { key: 'full_name', type: 'text', required: true, label_hi: 'पूरा नाम', label_en: 'Full name', placeholder_hi: 'अपना नाम दर्ज करें', placeholder_en: 'Enter your name' },
      { key: 'district', type: 'district', required: true, label_hi: 'जिला चुनें', label_en: 'Select district' },
      { key: 'blood_group', type: 'bloodgroup', required: true, label_hi: 'ब्लड ग्रुप चुनें', label_en: 'Select blood group' },
      { key: 'mobile', type: 'tel', required: true, label_hi: 'मोबाइल नंबर', label_en: 'Mobile number', placeholder_en: '10-digit mobile number' },
      { key: 'available', type: 'radio', required: true, label_hi: 'उपलब्धता', label_en: 'Availability', options: [{ value: 'yes', label_hi: 'हाँ', label_en: 'Yes' }, { value: 'no', label_hi: 'नहीं', label_en: 'No' }] },
      { key: 'occupation', type: 'text', required: false, label_hi: 'व्यवसाय', label_en: 'Occupation', placeholder_en: 'Your job' },
      { key: 'consent', type: 'checkbox', required: true, label_hi: 'मैं सहमति देता हूँ', label_en: 'I agree' },
    ],
  },
};

export const ARTICLE = {
  id: 1, slug: 'test-story', title_hi: 'हिंदी शीर्षक', title_en: 'English Headline', summary_hi: '', summary_en: 'Summary',
  category: 'uttarakhand', district: 'almora', image_url: '/img.png', author_hi: 'सोर समाचार डेस्क', author_en: 'Soar Samachar Desk',
  published_at: '2026-12-01T10:00:00Z', views: 5,
};

export const BOOT = {
  settings: SETTINGS,
  breaking: [{ id: 1, text_hi: 'ब्रेकिंग खबर', text_en: 'Big breaking story', article_slug: 'test-story' }],
  shows: [
    { slug: 'the-social-desk', name_hi: 'द सोशल डेस्क', name_en: 'The Social Desk' },
    { slug: 'wardat', name_hi: 'वारदात', name_en: 'Wardat' },
    { slug: 'siyasatnama', name_hi: 'सियासतनामा', name_en: 'Siyasatnama' },
    { slug: 'dewal', name_hi: 'देवाल (लोक कहानियाँ)', name_en: 'Dewal (Folk Tales)' },
  ],
  quote: { id: 1, text_hi: 'उठो, जागो', text_en: 'Arise, awake', author_hi: 'स्वामी विवेकानंद', author_en: 'Swami Vivekananda' },
};

export const HOME = {
  latest: [ARTICLE], pithoragarh: [], uttarakhand: [ARTICLE], health: [{ ...ARTICLE, id: 2, slug: 'health-story', category: 'health', district: null, title_en: 'Health Story', title_hi: 'हेल्थ खबर' }],
  aapkiKalam: [], sanskriti: [{ ...ARTICLE, id: 4, slug: 'culture-story', category: 'sanskriti', district: null, title_en: 'Culture Story', title_hi: 'संस्कृति खबर' }],
  mandir: [{ ...ARTICLE, id: 5, slug: 'temple-story', category: 'mandir', district: null, title_en: 'Patal Bhuvaneshwar', title_hi: 'पाताल भुवनेश्वर मंदिर' }],
  paryatanSthal: [],
  episodes: [{ id: 3, show_slug: 'wardat', slug: 'ep-1', title_en: 'Episode 1', title_hi: 'एपिसोड 1', youtube_id: 'dQw4w9WgXcQ', youtube_url: 'https://youtu.be/dQw4w9WgXcQ', episode_date: '2026-12-01' }],
};

export function mockFetch(extra = {}) {
  const routes = {
    '/api/bootstrap': BOOT, '/api/home': HOME, '/api/videos': [{ id: 9, youtube_id: 'jNQXAC9IVRw', title_en: 'Zoo video', title_hi: '' }],
    '/api/donors/stats': {}, ...extra,
  };
  global.fetch = jest.fn(async (url, opts = {}) => {
    const path = String(url).split('?')[0];
    if (String(url).startsWith('https://api.open-meteo.com')) return { ok: false, status: 503, text: async () => '', json: async () => ({}) };
    const key = `${opts.method || 'GET'} ${path}`;
    const hit = key in routes ? routes[key] : routes[path];
    if (hit === undefined) return { ok: false, status: 404, text: async () => JSON.stringify({ error: 'Not found' }) };
    const val = typeof hit === 'function' ? hit(opts) : hit;
    const status = (val && val.__status) || 200;
    return { ok: status < 400, status, text: async () => JSON.stringify(val), json: async () => val };
  });
  return global.fetch;
}

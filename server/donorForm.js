// Admin-customisable blood donor registration form (bilingual) + server-side validation of submissions.
const C = require('./constants');
const U = require('./util');

const FIELD_TYPES = ['text', 'textarea', 'number', 'tel', 'select', 'radio', 'checkbox', 'district', 'bloodgroup'];

/** Core fields power the donor directory — they can be relabelled but never removed or retyped. */
const CORE = {
  full_name: 'text',
  district: 'district',
  blood_group: 'bloodgroup',
  mobile: 'tel',
  consent: 'checkbox',
};
/** Built-in optional fields that map to database columns (can be removed by admin). */
const COLUMN_FIELDS = { area: 'text', available: 'radio', share_phone: 'checkbox' };

const DEFAULT_DONOR_FORM = {
  title_hi: 'रक्तदाता पंजीकरण फॉर्म',
  title_en: 'Blood Donor Registration Form',
  subtitle_hi: 'आपका एक छोटा-सा प्रयास किसी की जिंदगी बचा सकता है।',
  subtitle_en: "Your small effort can save someone's life.",
  fields: [
    { key: 'full_name', type: 'text', required: true, label_hi: 'पूरा नाम', label_en: 'Full name', placeholder_hi: 'अपना नाम दर्ज करें', placeholder_en: 'Enter your name' },
    { key: 'district', type: 'district', required: true, label_hi: 'जिला चुनें', label_en: 'Select district', placeholder_hi: '', placeholder_en: '' },
    { key: 'area', type: 'text', required: true, label_hi: 'गांव / क्षेत्र / मोहल्ला', label_en: 'Village / Area / Locality', placeholder_hi: 'अपना क्षेत्र दर्ज करें', placeholder_en: 'Enter your area' },
    { key: 'blood_group', type: 'bloodgroup', required: true, label_hi: 'ब्लड ग्रुप चुनें', label_en: 'Select blood group', placeholder_hi: '', placeholder_en: '' },
    { key: 'mobile', type: 'tel', required: true, label_hi: 'मोबाइल नंबर', label_en: 'Mobile number', placeholder_hi: '10 अंकों का मोबाइल नंबर', placeholder_en: '10-digit mobile number' },
    { key: 'age', type: 'number', required: true, min: 18, max: 65, label_hi: 'उम्र', label_en: 'Age', placeholder_hi: 'अपनी उम्र दर्ज करें', placeholder_en: 'Enter your age' },
    {
      key: 'available', type: 'radio', required: true, label_hi: 'रक्तदान के लिए उपलब्धता', label_en: 'Availability for blood donation', placeholder_hi: '', placeholder_en: '',
      options: [
        { value: 'yes', label_hi: 'जरूरत पड़ने पर रक्तदान कर सकता/सकती हूं', label_en: 'I can donate blood when needed' },
        { value: 'no', label_hi: 'फिलहाल उपलब्ध नहीं हूं', label_en: 'Not available at the moment' },
      ],
    },
    {
      key: 'consent', type: 'checkbox', required: true, placeholder_hi: '', placeholder_en: '',
      label_hi: 'मैं सहमति देता/देती हूं कि मेरी दी गई जानकारी सोर समाचार द्वारा सत्यापन और रक्तदाता सूची में शामिल करने के लिए इस्तेमाल की जा सकती है। मेरा मोबाइल नंबर बिना अनुमति सार्वजनिक नहीं किया जाएगा।',
      label_en: 'I agree that the information I provide may be used by Soar Samachar for verification and for inclusion in the blood donor list. My mobile number will not be made public without my permission.',
    },
    {
      key: 'share_phone', type: 'checkbox', required: false, placeholder_hi: '', placeholder_en: '',
      label_hi: 'मैं सहमति देता/देती हूँ कि मेरे द्वारा दिया गया मोबाइल नंबर सोर समाचार की Blood Donor Directory में सार्वजनिक रूप से प्रदर्शित किया जा सकता है, ताकि जरूरतमंद व्यक्ति रक्तदान के लिए मुझसे सीधे संपर्क कर सकें।',
      label_en: 'I agree that my mobile number may be displayed publicly in the Soar Samachar Blood Donor Directory, so that people in need can contact me directly for blood donation.',
    },
  ],
};

const str = (v, n) => String(v ?? '').slice(0, n);

/** Clean an admin-submitted form definition. Core fields are always kept with their fixed types. */
function sanitizeDonorForm(input) {
  const src = input && typeof input === 'object' ? input : {};
  const out = {
    title_hi: str(src.title_hi, 200), title_en: str(src.title_en, 200),
    subtitle_hi: str(src.subtitle_hi, 400), subtitle_en: str(src.subtitle_en, 400),
    fields: [],
  };
  const seen = new Set();
  for (const raw of Array.isArray(src.fields) ? src.fields.slice(0, 40) : []) {
    if (!raw || typeof raw !== 'object') continue;
    const key = String(raw.key || '').trim();
    if (!/^[a-z][a-z0-9_]{1,39}$/.test(key) || seen.has(key)) continue;
    let type = FIELD_TYPES.includes(raw.type) ? raw.type : 'text';
    if (CORE[key]) type = CORE[key];
    else if (COLUMN_FIELDS[key]) type = COLUMN_FIELDS[key];
    const f = {
      key, type,
      required: CORE[key] ? true : !!raw.required,
      label_hi: str(raw.label_hi, 600), label_en: str(raw.label_en, 600),
      placeholder_hi: str(raw.placeholder_hi, 200), placeholder_en: str(raw.placeholder_en, 200),
    };
    if (!f.label_hi && !f.label_en) f.label_en = key;
    if (type === 'number') {
      if (raw.min !== '' && raw.min !== null && Number.isFinite(Number(raw.min))) f.min = Number(raw.min);
      if (raw.max !== '' && raw.max !== null && Number.isFinite(Number(raw.max))) f.max = Number(raw.max);
    }
    if (type === 'select' || type === 'radio') {
      const opts = [];
      const vals = new Set();
      for (const o of Array.isArray(raw.options) ? raw.options.slice(0, 30) : []) {
        const value = str(o && o.value, 80).trim();
        if (!value || vals.has(value)) continue;
        vals.add(value);
        opts.push({ value, label_hi: str(o.label_hi, 300), label_en: str(o.label_en, 300) });
      }
      if (key === 'available') {
        // keep the yes/no semantics the directory relies on
        for (const d of DEFAULT_DONOR_FORM.fields.find((x) => x.key === 'available').options) {
          if (!vals.has(d.value)) opts.push({ ...d });
        }
      }
      f.options = opts;
    }
    seen.add(key);
    out.fields.push(f);
  }
  // re-add any missing core field
  for (const key of Object.keys(CORE)) {
    if (!seen.has(key)) out.fields.push({ ...DEFAULT_DONOR_FORM.fields.find((x) => x.key === key) });
  }
  return out;
}

/**
 * Validate a public submission against the current form definition.
 * Returns { columns, extra } or throws { details } via the provided error factory.
 */
function validateSubmission(form, body, makeError) {
  const errors = {};
  const columns = { available: true, share_phone: false, consent: false, area: '' };
  const extra = {};
  const msg = (en, hi) => ({ en, hi });

  for (const f of form.fields) {
    const v = body[f.key];
    const empty = v === undefined || v === null || (typeof v === 'string' && !v.trim());
    switch (f.type) {
      case 'checkbox': {
        const b = v === true;
        if (f.required && !b) errors[f.key] = msg('This consent is required', 'यह सहमति आवश्यक है');
        if (f.key in columns || CORE[f.key]) columns[f.key] = b;
        else extra[f.key] = b;
        break;
      }
      case 'district':
        if (!C.ALL_DISTRICTS.includes(v) && v !== 'other') errors[f.key] = msg('Please choose a district', 'कृपया जिला चुनें');
        else columns.district = v;
        break;
      case 'bloodgroup':
        if (!C.BLOOD_GROUPS.includes(v)) errors[f.key] = msg('Please choose a blood group', 'कृपया ब्लड ग्रुप चुनें');
        else columns.blood_group = v;
        break;
      case 'tel': {
        const m = U.normalizeMobile(v);
        if (f.key === 'mobile' || !empty) {
          if (!/^[6-9]\d{9}$/.test(m)) errors[f.key] = msg('Enter a valid 10-digit mobile number', 'मान्य 10 अंकों का मोबाइल नंबर दर्ज करें');
        }
        if (f.key === 'mobile') columns.mobile = m;
        else if (!empty) extra[f.key] = m;
        break;
      }
      case 'number': {
        if (empty) {
          if (f.required) errors[f.key] = msg('Required', 'आवश्यक');
          break;
        }
        const n = Number(v);
        if (!Number.isFinite(n)) errors[f.key] = msg('Enter a number', 'संख्या दर्ज करें');
        else if (f.min !== undefined && n < f.min) errors[f.key] = msg(`Must be at least ${f.min}`, `कम से कम ${f.min} होना चाहिए`);
        else if (f.max !== undefined && n > f.max) errors[f.key] = msg(`Must be at most ${f.max}`, `अधिकतम ${f.max} होना चाहिए`);
        else extra[f.key] = n;
        break;
      }
      case 'select':
      case 'radio': {
        if (empty) {
          if (f.required) errors[f.key] = msg('Please choose an option', 'कृपया एक विकल्प चुनें');
          break;
        }
        if (!(f.options || []).some((o) => o.value === v)) {
          errors[f.key] = msg('Please choose a valid option', 'कृपया मान्य विकल्प चुनें');
          break;
        }
        if (f.key === 'available') columns.available = v === 'yes';
        else extra[f.key] = v;
        break;
      }
      default: {
        // text / textarea
        const s = String(v ?? '').trim().slice(0, f.type === 'textarea' ? 1000 : 200);
        if (f.required && !s) {
          errors[f.key] = msg('Required', 'आवश्यक');
          break;
        }
        if (f.key === 'full_name') {
          if (s.length < 2) errors[f.key] = msg('Please enter your full name', 'कृपया पूरा नाम दर्ज करें');
          columns.full_name = s;
        } else if (f.key === 'area') columns.area = s;
        else if (s) extra[f.key] = s;
      }
    }
  }
  if (Object.keys(errors).length) throw makeError(errors);
  return { columns, extra };
}

module.exports = { DEFAULT_DONOR_FORM, FIELD_TYPES, CORE, COLUMN_FIELDS, sanitizeDonorForm, validateSubmission };

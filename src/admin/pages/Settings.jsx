import React, { useEffect, useState } from 'react';
import { api } from '../../api/client';
import { useAdmin } from '../AdminContext';
import { Field, validateFields } from '../fields';
import { DEFAULT_PAGES } from '../../pages/StaticPages';
import { useSite } from '../../context/SiteContext';
import { allDistrictOptions } from './options';
import LabelsEditor from './LabelsEditor';

const phoneCheck = (v) => (v && !/^\+?[\d\s-]{10,16}$/.test(String(v).trim()) ? 'Enter a valid phone number, e.g. +91 93899 25581' : '');
const PAGE_HELP = 'Leave empty to use the built-in text. Blank line = new paragraph · "## " at the start of a line = heading · "- " = list item.';
const pageField = (kind, lang) => ({
  key: `${kind}${lang === 'hi' ? 'Hi' : 'En'}`,
  label: `${DEFAULT_PAGES[kind][lang].title} – ${lang === 'hi' ? 'Hindi' : 'English'}`,
  type: 'textarea', rows: 6, width: 'col-md-6', max: 30000, help: PAGE_HELP, placeholder: DEFAULT_PAGES[kind][lang].text.slice(0, 220),
});

const GROUPS = [
  {
    title: 'Branding', icon: 'bi-palette-fill', fields: [
      { key: 'logoUrl', label: 'Logo', type: 'image', width: 'col-md-6' },
      { key: 'ogImageUrl', label: 'Social share cover image (WhatsApp / Facebook / X)', type: 'image', width: 'col-md-6', help: 'Shown when a page link is shared. Landscape 1200×630 px works best. Stories use their own cover photo.' },
      { key: 'siteNameEn', label: 'Site name – English', width: 'col-md-6' },
      { key: 'siteNameHi', label: 'Site name – Hindi', width: 'col-md-6' },
      { key: 'taglineHi', label: 'Tagline – Hindi', width: 'col-md-6' },
      { key: 'taglineEn', label: 'Tagline – English', width: 'col-md-6' },
    ],
  },
  {
    title: 'Facebook, YouTube & social links', icon: 'bi-share-fill', fields: [
      { key: 'facebookUrl', label: 'Facebook page link', type: 'url', width: 'col-md-6' },
      { key: 'youtubeUrl', label: 'YouTube channel link', type: 'url', width: 'col-md-6' },
      { key: 'youtubeChannelId', label: 'YouTube Channel ID (for automatic latest videos)', width: 'col-md-6', placeholder: 'UCxxxxxxxxxxxxxxxxxxxxxx', help: 'YouTube Studio → Settings → Channel → Advanced settings → Channel ID. Leave empty to show only videos added manually.' },
      { key: 'instagramUrl', label: 'Instagram link (optional)', type: 'url', width: 'col-md-6' },
      { key: 'twitterUrl', label: 'X / Twitter link (optional)', type: 'url', width: 'col-md-6' },
      { key: 'whatsappUrl', label: 'WhatsApp channel link (optional)', type: 'url', width: 'col-md-6' },
    ],
  },
  {
    title: 'Contact details', icon: 'bi-telephone-fill', fields: [
      { key: 'contactEmail', label: 'Email (shown in footer)', type: 'email', width: 'col-md-6' },
      { key: 'contactPhone', label: 'Contact number (shown in footer)', width: 'col-md-6', validate: phoneCheck },
      { key: 'bloodHelpline', label: 'Blood donor helpline number', width: 'col-md-6', help: 'Shown when a donor has chosen to keep their number private.' },
      { key: 'addressEn', label: 'Address – English', width: 'col-md-6' },
      { key: 'addressHi', label: 'Address – Hindi', width: 'col-md-6' },
    ],
  },
  {
    title: 'Homepage sections (in display order)', icon: 'bi-house-fill', fields: [
      { key: 'showLatest', label: 'ताज़ा प्रकाशित (Latest Published)', type: 'bool', width: 'col-md-4' },
      { key: 'showQuote', label: 'आज का विचार (Thought of the Day)', type: 'bool', width: 'col-md-4' },
      { key: 'showPithoragarh', label: 'पिथौरागढ़ की खबरें', type: 'bool', width: 'col-md-4' },
      { key: 'showBloodDonors', label: 'रक्तदाता अभियान (Blood Donor Initiative)', type: 'bool', width: 'col-md-4' },
      { key: 'showUttarakhand', label: 'उत्तराखंड की खबरें', type: 'bool', width: 'col-md-4' },
      { key: 'showSoarSpecial', label: 'सोर स्पेशल', type: 'bool', width: 'col-md-4' },
      { key: 'showHealth', label: 'हेल्थ (Health)', type: 'bool', width: 'col-md-4' },
      { key: 'showAapkiKalam', label: 'आपकी कलम', type: 'bool', width: 'col-md-4' },
      { key: 'showSanskriti', label: 'संस्कृति (Culture)', type: 'bool', width: 'col-md-4' },
      { key: 'showParyatan', label: 'पर्यटन (मंदिर · अन्य पर्यटन स्थल)', type: 'bool', width: 'col-md-4' },
      { key: 'showWeather', label: 'मौसम (Weather)', type: 'bool', width: 'col-md-4' },
      { key: 'showSocial', label: 'हमसे जुड़ें (Connect with us)', type: 'bool', width: 'col-md-4' },
      { key: 'showVideos', label: 'नवीनतम YouTube वीडियो', type: 'bool', width: 'col-md-4' },
      { key: 'weatherDistrict', label: 'Default weather location', type: 'select', options: allDistrictOptions, placeholder: false, width: 'col-md-6' },
    ],
    note: 'Advertisement slots on the homepage: Top slider (below breaking news — ads ticked “Top slider”; shows the header banner when there are none) · after आज का विचार · after रक्तदाता अभियान · after मौसम · at the bottom. Manage the ads in Advertisements.',
  },
  {
    title: 'Advertisement', icon: 'bi-megaphone-fill', fields: [
      { key: 'adsEnabled', label: 'Show advertisements on the website', type: 'bool', width: 'col-md-4' },
      { key: 'adPopupEnabled', label: 'Show popup ad when opening a story / section', type: 'bool', width: 'col-md-4' },
      { key: 'adPopupSeconds', label: 'Popup duration (seconds)', type: 'number', width: 'col-md-4', validate: (v) => (Number(v) < 1 || Number(v) > 30 ? 'Between 1 and 30 seconds' : '') },
      { key: 'adPhone', label: 'Advertisement contact number', width: 'col-md-4', validate: phoneCheck },
      { key: 'adWhatsapp', label: 'Advertisement WhatsApp number (empty = same)', width: 'col-md-4', validate: (v) => (v ? phoneCheck(v) : '') },
      { key: 'topSliderMax', label: 'Top slider: number of slides', type: 'number', width: 'col-md-4', validate: (v) => (Number(v) < 1 || Number(v) > 10 ? 'Between 1 and 10' : '') },
      { key: 'topSliderSeconds', label: 'Top slider: seconds per slide', type: 'number', width: 'col-md-4', validate: (v) => (Number(v) < 2 || Number(v) > 30 ? 'Between 2 and 30 seconds' : '') },
      { key: 'adContactHi', label: 'Advertisement text – Hindi', width: 'col-md-8' },
      { key: 'adContactEn', label: 'Advertisement text – English', width: 'col-md-12' },
    ],
  },
  {
    title: 'About us text', icon: 'bi-info-circle-fill', fields: [
      { key: 'aboutEn', label: 'About us – English', type: 'textarea', rows: 5, width: 'col-md-6' },
      { key: 'aboutHi', label: 'About us – Hindi', type: 'textarea', rows: 5, width: 'col-md-6' },
    ],
  },
  {
    title: 'Footer & legal', icon: 'bi-layout-text-window-reverse', fields: [
      { key: 'copyrightText', label: 'Copyright line ({year} = current year)', width: 'col-md-6', required: true, max: 200 },
      { key: 'registrationNumber', label: 'Registration number (shown in footer)', width: 'col-md-6', max: 100 },
    ],
    note: 'Footer shows: logo | name, tagline, "हमें फॉलो करें" icons (social links above), महत्वपूर्ण लिंक (About, Contact, Advertise with us, Privacy policy, Disclaimer), address, email, contact number, copyright and registration number.',
  },
  {
    title: 'Pages: Privacy · Terms · Disclaimer · Advertise with us', icon: 'bi-file-earmark-text-fill', fields: [
      pageField('privacy', 'hi'), pageField('privacy', 'en'),
      pageField('terms', 'hi'), pageField('terms', 'en'),
      pageField('disclaimer', 'hi'), pageField('disclaimer', 'en'),
      pageField('advertise', 'hi'), pageField('advertise', 'en'),
    ],
  },
  {
    title: 'SEO, social sharing & AI search', icon: 'bi-search', fields: [
      { key: 'siteUrl', label: 'Website address (canonical links, sitemap, share previews)', type: 'url', width: 'col-md-6', required: true },
      { key: 'seoTitle', label: 'Default meta title', width: 'col-md-6', max: 120, ideal: [40, 70] },
      { key: 'seoDescription', label: 'Default meta description', type: 'textarea', rows: 2, max: 320, ideal: [120, 160], width: 'col-md-6' },
      { key: 'seoKeywords', label: 'Keywords (comma separated)', type: 'textarea', rows: 2, width: 'col-md-6', max: 500 },
      { key: 'googleSiteVerification', label: 'Google Search Console verification code', width: 'col-md-6', placeholder: 'content="…" value of the HTML tag', help: 'Search Console → Add property → HTML tag. Paste only the content value.' },
      { key: 'bingSiteVerification', label: 'Bing Webmaster verification code', width: 'col-md-6' },
    ],
    links: [['/sitemap.xml', 'sitemap.xml'], ['/news-sitemap.xml', 'Google News sitemap'], ['/robots.txt', 'robots.txt'], ['/llms.txt', 'llms.txt (AI engines)']],
  },
  {
    title: 'Analytics', icon: 'bi-graph-up-arrow', fields: [
      { key: 'gaMeasurementId', label: 'Google Analytics 4 Measurement ID (optional)', width: 'col-md-6', placeholder: 'G-XXXXXXXXXX', validate: (v) => (v && !/^G-[A-Z0-9]{4,20}$/i.test(String(v).trim()) ? 'Format: G-XXXXXXXXXX' : '') },
    ],
    note: 'Built-in visitor analytics always run (see Analytics in the sidebar) — anonymous, no cookies. Add a GA4 ID only if you also want Google Analytics.',
  },
];

const SettingsAdmin = () => {
  const { notify } = useAdmin();
  const { refresh } = useSite();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api('/api/admin/settings', { admin: true }).then(setForm).catch((e) => notify(e.message, 'danger'));
  }, [notify]);

  const [errors, setErrors] = useState({});
  const setField = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((x) => {
      if (!x[k]) return x;
      const next = { ...x };
      delete next[k];
      return next;
    });
  };

  const save = async (e) => {
    e.preventDefault();
    const errs = validateFields(GROUPS.flatMap((g) => g.fields), form);
    setErrors(errs);
    if (Object.keys(errs).length) {
      notify(`Please fix ${Object.keys(errs).length} highlighted field(s).`, 'danger');
      requestAnimationFrame(() => {
        const el = document.querySelector('[data-testid="settings-form"] .is-invalid, [data-testid="settings-form"] .invalid-feedback');
        if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      });
      return;
    }
    setSaving(true);
    try {
      const saved = await api('/api/admin/settings', { method: 'PUT', admin: true, body: form });
      setForm(saved);
      notify('Site settings saved to database ✓');
      refresh();
    } catch (err) {
      notify(err.message, 'danger');
    } finally {
      setSaving(false);
    }
  };

  if (!form) return <div className="p-4"><span className="spinner-border spinner-border-sm text-danger me-2"></span>Loading…</div>;

  return (
    <form className="admin-page" onSubmit={save} noValidate data-testid="settings-form">
      <div className="admin-page-head">
        <div>
          <h1 className="admin-title"><i className="bi bi-gear-fill me-2"></i>Site Settings</h1>
          <p className="text-muted small mb-0">Logo, share cover image, names, social links, contact details, homepage sections, menu & section titles, footer, policy pages, SEO and analytics.</p>
        </div>
        <button type="submit" className="btn btn-danger" disabled={saving} data-testid="settings-save">
          {saving ? 'Saving…' : <><i className="bi bi-check2-circle me-1"></i>Save all settings</>}
        </button>
      </div>
      {GROUPS.map((g) => (
        <React.Fragment key={g.title}>
        <section className="admin-card mb-3">
          <h2 className="admin-card-title"><i className={`bi ${g.icon} me-2`}></i>{g.title}</h2>
          <div className="row g-3">
            {g.fields.map((f) => (
              <div key={f.key} className={f.width || 'col-12'}>
                <Field f={f} form={form} setField={setField} error={errors[f.key]} />
              </div>
            ))}
          </div>
          {g.note && <p className="small text-muted mt-3 mb-0"><i className="bi bi-info-circle me-1"></i>{g.note}</p>}
          {g.links && (
            <div className="d-flex flex-wrap gap-2 mt-3">
              {g.links.map(([href, label]) => <a key={href} href={href} target="_blank" rel="noreferrer" className="btn btn-sm btn-outline-secondary"><i className="bi bi-box-arrow-up-right me-1"></i>{label}</a>)}
            </div>
          )}
        </section>
        {g.title.startsWith('Homepage sections') && <LabelsEditor value={form.labels} onChange={(v) => setField('labels', v)} />}
        </React.Fragment>
      ))}
      <div className="text-end">
        <button type="submit" className="btn btn-danger" disabled={saving}>{saving ? 'Saving…' : 'Save all settings'}</button>
      </div>
    </form>
  );
};

export default SettingsAdmin;

import React, { useEffect, useState } from 'react';
import { api } from '../../api/client';
import { useAdmin } from '../AdminContext';
import { Field } from '../fields';
import { useSite } from '../../context/SiteContext';
import { allDistrictOptions } from './options';

const GROUPS = [
  {
    title: 'Branding', icon: 'bi-palette-fill', fields: [
      { key: 'logoUrl', label: 'Logo', type: 'image', width: 'col-md-6' },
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
      { key: 'contactEmail', label: 'Email', width: 'col-md-6' },
      { key: 'contactPhone', label: 'Phone', width: 'col-md-6' },
      { key: 'bloodHelpline', label: 'Blood donor helpline number', width: 'col-md-6', help: 'Shown when a donor has chosen to keep their number private.' },
      { key: 'addressEn', label: 'Address – English', width: 'col-md-6' },
      { key: 'addressHi', label: 'Address – Hindi', width: 'col-md-6' },
    ],
  },
  {
    title: 'Homepage', icon: 'bi-house-fill', fields: [
      { key: 'weatherDistrict', label: 'Default weather location', type: 'select', options: allDistrictOptions, placeholder: false, width: 'col-md-6' },
      { key: 'showWeather', label: 'Show weather section', type: 'bool', width: 'col-md-6' },
      { key: 'showQuote', label: 'Show "Thought of the Day"', type: 'bool', width: 'col-md-6' },
      { key: 'showBloodDonors', label: 'Show Blood Donor Initiative highlight', type: 'bool', width: 'col-md-6' },
      { key: 'showLatest', label: 'Show "ताज़ा प्रकाशित" (Latest Published) section', type: 'bool', width: 'col-md-6' },
    ],
  },
  {
    title: 'Advertisement', icon: 'bi-megaphone-fill', fields: [
      { key: 'adsEnabled', label: 'Show advertisements on the website', type: 'bool', width: 'col-md-4' },
      { key: 'adPopupEnabled', label: 'Show popup ad when opening a story / section', type: 'bool', width: 'col-md-4' },
      { key: 'adPopupSeconds', label: 'Popup duration (seconds)', type: 'number', width: 'col-md-4' },
      { key: 'adPhone', label: 'Advertisement contact number', width: 'col-md-4' },
      { key: 'adContactHi', label: 'Advertisement text – Hindi', width: 'col-md-8' },
      { key: 'adContactEn', label: 'Advertisement text – English', width: 'col-md-12' },
    ],
  },
  {
    title: 'About & footer text', icon: 'bi-info-circle-fill', fields: [
      { key: 'aboutEn', label: 'About us – English', type: 'textarea', rows: 5, width: 'col-md-6' },
      { key: 'aboutHi', label: 'About us – Hindi', type: 'textarea', rows: 5, width: 'col-md-6' },
      { key: 'footerEn', label: 'Footer text – English', type: 'textarea', rows: 2, width: 'col-md-6' },
      { key: 'footerHi', label: 'Footer text – Hindi', type: 'textarea', rows: 2, width: 'col-md-6' },
    ],
  },
  {
    title: 'SEO', icon: 'bi-search', fields: [
      { key: 'siteUrl', label: 'Website address (used in sitemap.xml)', type: 'url', width: 'col-md-6' },
      { key: 'seoTitle', label: 'Default SEO title', width: 'col-md-6' },
      { key: 'seoDescription', label: 'Default meta description', type: 'textarea', rows: 2 },
    ],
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

  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const save = async (e) => {
    e.preventDefault();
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
    <form className="admin-page" onSubmit={save} data-testid="settings-form">
      <div className="admin-page-head">
        <div>
          <h1 className="admin-title"><i className="bi bi-gear-fill me-2"></i>Site Settings</h1>
          <p className="text-muted small mb-0">Logo, names, tagline, Facebook & YouTube links, contact details, homepage sections and SEO.</p>
        </div>
        <button type="submit" className="btn btn-danger" disabled={saving} data-testid="settings-save">
          {saving ? 'Saving…' : <><i className="bi bi-check2-circle me-1"></i>Save all settings</>}
        </button>
      </div>
      {GROUPS.map((g) => (
        <section key={g.title} className="admin-card mb-3">
          <h2 className="admin-card-title"><i className={`bi ${g.icon} me-2`}></i>{g.title}</h2>
          <div className="row g-3">
            {g.fields.map((f) => (
              <div key={f.key} className={f.width || 'col-12'}>
                <Field f={f} form={form} setField={setField} />
              </div>
            ))}
          </div>
        </section>
      ))}
      <div className="text-end">
        <button type="submit" className="btn btn-danger" disabled={saving}>{saving ? 'Saving…' : 'Save all settings'}</button>
      </div>
    </form>
  );
};

export default SettingsAdmin;

import React, { useState } from 'react';
import { translations } from '../../context/LanguageContext';

// Texts the admin can rename. Empty = built-in text. Saved in settings.labels and applied by t() on the site.
export const LABEL_GROUPS = [
  {
    title: 'Main menu',
    keys: ['nav_home', 'nav_pithoragarh', 'nav_uttarakhand', 'nav_national', 'nav_soarSpecial', 'nav_paryatan', 'nav_aapkiKalam', 'nav_explainer', 'nav_bloodDonors'],
  },
  {
    title: 'Homepage section titles',
    keys: [
      'breakingNews', 'latestKicker', 'latestPublished', 'pithoragarhNews', 'uttarakhandNews', 'soarSpecialTitle', 'soarSpecialSub',
      'latestEpisodes', 'healthNews', 'sanskritiNews', 'paryatanNews', 'paryatanSub', 'mandir', 'otherTouristPlaces',
      'connectWithUs', 'latestVideos',
    ],
  },
  {
    title: 'Footer & buttons',
    keys: ['followUs', 'importantLinks', 'contactInfo', 'aboutUs', 'contactUs', 'advertiseWithUs', 'privacyPolicy', 'disclaimer', 'terms', 'viewAll', 'read', 'searchPlaceholder'],
  },
];

const builtIn = (key, lang) => (translations[lang] && translations[lang][key]) || translations.en[key] || key;

/** Admin → Site Settings → "Menu & section titles": rename any menu item or section heading (Hindi + English). */
const LabelsEditor = ({ value, onChange }) => {
  const labels = value && typeof value === 'object' ? value : {};
  const [filter, setFilter] = useState('');
  const set = (key, lang, text) => {
    const cur = labels[key] || { hi: '', en: '' };
    const next = { ...labels, [key]: { ...cur, [lang]: text } };
    if (!next[key].hi && !next[key].en) delete next[key];
    onChange(next);
  };
  const q = filter.trim().toLowerCase();
  const changed = Object.keys(labels).length;
  return (
    <section className="admin-card mb-3" data-testid="labels-editor">
      <h2 className="admin-card-title"><i className="bi bi-type me-2"></i>Menu & section titles</h2>
      <p className="small text-muted">
        Rename any menu item, section heading or button. Leave a box empty to keep the built-in text (shown in grey).
        {changed > 0 && <> · <strong>{changed}</strong> renamed · <button type="button" className="btn btn-link btn-sm p-0 align-baseline" onClick={() => onChange({})}>reset all</button></>}
      </p>
      <input type="search" className="form-control form-control-sm mb-3" placeholder="Filter…" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter labels" />
      {LABEL_GROUPS.map((g) => {
        const keys = g.keys.filter((k) => !q || [k, builtIn(k, 'hi'), builtIn(k, 'en')].some((x) => x.toLowerCase().includes(q)));
        if (!keys.length) return null;
        return (
          <div key={g.title} className="mb-3">
            <h3 className="h6 fw-bold mb-2">{g.title}</h3>
            <div className="row g-2">
              {keys.map((k) => (
                <div className="col-md-6" key={k}>
                  <div className="input-group input-group-sm">
                    <span className="input-group-text" style={{ minWidth: 34 }}>हि</span>
                    <input className="form-control" value={(labels[k] && labels[k].hi) || ''} placeholder={builtIn(k, 'hi')} onChange={(e) => set(k, 'hi', e.target.value)} maxLength={160} aria-label={`${builtIn(k, 'en')} – Hindi`} data-testid={`label-${k}-hi`} />
                    <span className="input-group-text" style={{ minWidth: 34 }}>EN</span>
                    <input className="form-control" value={(labels[k] && labels[k].en) || ''} placeholder={builtIn(k, 'en')} onChange={(e) => set(k, 'en', e.target.value)} maxLength={160} aria-label={`${builtIn(k, 'en')} – English`} data-testid={`label-${k}-en`} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </section>
  );
};

export default LabelsEditor;

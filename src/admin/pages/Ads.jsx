import React from 'react';
import CrudPage from '../CrudPage';
import { short, thumb, yes } from './options';

const istToday = () => new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);

export function adStatus(ad, today = istToday()) {
  if (!ad.is_active) return { label: 'Paused', cls: 'text-bg-secondary' };
  if (ad.start_date && ad.start_date > today) return { label: 'Scheduled', cls: 'text-bg-info' };
  if (ad.end_date && ad.end_date < today) return { label: 'Expired', cls: 'text-bg-dark' };
  return { label: 'Live', cls: 'text-bg-success' };
}

const placementLabel = { popup: 'Popup (5-sec)', banner: 'Banner slots', both: 'Popup + Banner', none: '—' };
const PHONE_RE = /^\+?[\d\s-]{10,16}$/;
const LINK_RE = /^(https?:\/\/\S+|tel:\+?[\d\s-]{6,20}|\/(?![/\\])\S*)$/i;

const AdsAdmin = () => (
  <CrudPage
    resource="ads"
    title="Advertisements"
    icon="bi-megaphone-fill"
    description="Post area (local) ads and paid ads. Top slider: up to 3 ads rotate at the top of the homepage every 3 seconds (change in Site Settings). Popup ads appear for a few seconds when a reader opens a story or section. Banner ads rotate in the ad slots. Tapping any ad opens Call / WhatsApp buttons for the phone numbers below."
    createLabel="Add advertisement"
    itemName={(r) => r.title_en || r.title_hi || r.advertiser || `Ad #${r.id}`}
    searchKeys={['title_hi', 'title_en', 'advertiser', 'area']}
    defaults={() => ({ title_hi: '', title_en: '', image_url: '', link_url: '', ad_type: 'paid', area: '', advertiser: '', phone: '', whatsapp: '', placement: 'both', top_slider: false, start_date: istToday(), end_date: '', is_active: true, sort_order: 0 })}
    validate={(f) => {
      const e = {};
      if (f.placement === 'none' && !f.top_slider) e.placement = 'Pick at least one place (or tick “Top slider”)';
      if (f.phone && !PHONE_RE.test(f.phone)) e.phone = 'Enter a valid phone number';
      if (f.whatsapp && !PHONE_RE.test(f.whatsapp)) e.whatsapp = 'Enter a valid WhatsApp number';
      if (f.link_url && !LINK_RE.test(f.link_url)) e.link_url = 'Use https://…, tel:… or /page';
      if (f.start_date && f.end_date && f.end_date < f.start_date) e.end_date = 'End date must be after start date';
      return e;
    }}
    toPayload={(f) => {
      const p = { ...f, sort_order: f.sort_order === '' ? 0 : f.sort_order };
      ['id', 'clicks', 'created_at', 'updated_at'].forEach((k) => delete p[k]);
      return p;
    }}
    fields={[
      { section: 'Advertisement creative' },
      { key: 'image_url', label: 'Advertisement image / poster', type: 'image', required: true, width: 'col-md-6', help: 'Top slider: use a wide 3:1 poster, e.g. 1500×500 px (shown the same shape on phones and computers).' },
      { key: 'ad_type', label: 'Ad type', type: 'select', placeholder: false, width: 'col-md-3', options: [{ value: 'paid', label: 'Paid ad (प्रायोजित)' }, { value: 'area', label: 'Area ad (स्थानीय)' }] },
      { key: 'placement', label: 'Popup / banner slots', type: 'select', placeholder: false, width: 'col-md-3', options: [{ value: 'both', label: 'Popup + Banner' }, { value: 'popup', label: 'Popup only (5-sec)' }, { value: 'banner', label: 'Banner slots only' }, { value: 'none', label: 'Neither (top slider only)' }] },
      { key: 'top_slider', label: 'Show in the homepage top slider (first 3 by order)', type: 'bool', width: 'col-md-6' },
      { key: 'title_hi', label: 'Caption – Hindi (optional)', width: 'col-md-6', lang: 'hi' },
      { key: 'title_en', label: 'Caption – English (optional)', width: 'col-md-6', lang: 'en' },
      { section: 'Advertiser & link' },
      { key: 'advertiser', label: 'Advertiser / business name', width: 'col-md-4' },
      { key: 'area', label: 'Area (e.g. Pithoragarh market)', width: 'col-md-4' },
      { key: 'phone', label: 'Call number (Call button)', width: 'col-md-6', placeholder: '+91 98765 43210' },
      { key: 'whatsapp', label: 'WhatsApp number (empty = same as call number)', width: 'col-md-6', placeholder: '+91 98765 43210' },
      { key: 'link_url', label: 'Website link (optional “Visit” button)', width: 'col-md-12', placeholder: 'https://… or /pithoragarh' },
      { section: 'Schedule' },
      { key: 'start_date', label: 'Start date', type: 'date', width: 'col-md-3' },
      { key: 'end_date', label: 'End date (optional)', type: 'date', width: 'col-md-3' },
      { key: 'sort_order', label: 'Order (smaller first)', type: 'number', width: 'col-md-3' },
      { key: 'is_active', label: 'Active', type: 'bool', width: 'col-md-3' },
    ]}
    columns={[
      { label: 'Ad', width: 90, render: (r) => thumb(r.image_url) },
      { label: 'Details', render: (r) => (
        <div>
          <div className="fw-semibold">{short(r.title_en || r.title_hi || r.advertiser || `Ad #${r.id}`, 70)}</div>
          <div className="small text-muted">{[r.advertiser, r.area, r.phone, r.whatsapp && `WA ${r.whatsapp}`].filter(Boolean).join(' · ')}</div>
        </div>
      ) },
      { label: 'Type', render: (r) => <span className={`badge ${r.ad_type === 'area' ? 'text-bg-warning' : 'text-bg-primary'}`}>{r.ad_type === 'area' ? 'Area' : 'Paid'}</span> },
      { label: 'Placement', render: (r) => (
        <span className="small">
          {r.top_slider && <span className="badge text-bg-danger me-1" data-testid="ad-slider-badge">Top slider</span>}
          {placementLabel[r.placement] || r.placement}
        </span>
      ) },
      { label: 'Dates', render: (r) => <span className="small text-nowrap">{r.start_date || '—'} → {r.end_date || '∞'}</span> },
      { label: 'Status', render: (r) => { const s = adStatus(r); return <span className={`badge ${s.cls}`} data-testid="ad-status">{s.label}</span>; } },
      { label: 'Clicks', render: (r) => <strong>{r.clicks}</strong> },
      { label: 'Active', render: (r, h) => <button type="button" className="btn btn-sm p-0 border-0 bg-transparent" title="Toggle" onClick={() => h.patch(r, { is_active: !r.is_active }, r.is_active ? 'Ad paused' : 'Ad activated')}>{yes(r.is_active)}</button> },
    ]}
  />
);

export default AdsAdmin;

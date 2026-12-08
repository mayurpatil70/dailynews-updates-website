import React from 'react';
import CrudPage from '../CrudPage';
import { formatDate } from '../../utils/format';
import { short } from './options';

const STATUS = [
  { value: 'new', label: 'New' },
  { value: 'read', label: 'Read' },
  { value: 'replied', label: 'Replied' },
  { value: 'spam', label: 'Spam' },
];
const BADGE = { new: 'text-bg-danger', read: 'text-bg-secondary', replied: 'text-bg-success', spam: 'text-bg-dark' };

/** Messages from the Contact Us and Advertise with Us forms (validated + spam-filtered by the API). */
const MessagesAdmin = () => (
  <CrudPage
    resource="messages"
    title="Messages"
    icon="bi-envelope-paper-fill"
    description="Contact Us and Advertise with Us enquiries. Bots are filtered out (hidden honeypot field, minimum typing time, 5 messages per 10 minutes per device)."
    canCreate={false}
    searchKeys={['name', 'email', 'phone', 'subject', 'message']}
    itemName={(r) => `${r.name} – ${short(r.message, 30)}`}
    toPayload={(f) => ({ status: f.status })}
    fields={[
      { section: 'Message' },
      { render: (r) => (
        <div className="admin-message">
          <div className="d-flex flex-wrap gap-3 small mb-2">
            <span><i className="bi bi-person me-1"></i><strong>{r.name}</strong></span>
            {r.email && <a href={`mailto:${r.email}?subject=${encodeURIComponent(`Re: ${r.subject || 'Soar Samachar'}`)}`}><i className="bi bi-envelope me-1"></i>{r.email}</a>}
            {r.phone && <a href={`tel:+91${r.phone}`}><i className="bi bi-telephone me-1"></i>{r.phone}</a>}
            {r.phone && <a href={`https://wa.me/91${r.phone}`} target="_blank" rel="noreferrer"><i className="bi bi-whatsapp me-1"></i>WhatsApp</a>}
            <span className="text-muted">{formatDate(r.created_at, 'en', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>
          </div>
          {r.subject && <div className="fw-semibold mb-1">{r.subject}</div>}
          <p className="mb-0" style={{ whiteSpace: 'pre-wrap' }}>{r.message}</p>
        </div>
      ) },
      { key: 'status', label: 'Status', type: 'select', options: STATUS, placeholder: false, width: 'col-md-4', required: true },
    ]}
    columns={[
      { label: 'Type', width: 110, render: (r) => <span className={`badge ${r.kind === 'advertise' ? 'text-bg-warning' : 'text-bg-info'}`}>{r.kind === 'advertise' ? 'Advertise' : 'Contact'}</span> },
      { label: 'From', render: (r) => (
        <div className="small">
          <div className="fw-semibold">{r.name}</div>
          <div className="text-muted">{[r.email, r.phone].filter(Boolean).join(' · ')}</div>
        </div>
      ) },
      { label: 'Message', render: (r) => <span className="small">{r.subject && <strong>{short(r.subject, 40)} — </strong>}{short(r.message, 110)}</span> },
      { label: 'Date', render: (r) => <span className="small text-nowrap">{formatDate(r.created_at, 'en')}</span> },
      { label: 'Status', render: (r, h) => (
        <select className="form-select form-select-sm" style={{ width: 110 }} value={r.status} onChange={(e) => h.patch(r, { status: e.target.value })} aria-label="Status">
          {STATUS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      ) },
    ]}
    rowActions={(r) => <span className={`badge ${BADGE[r.status] || 'text-bg-light'} me-1`}>{r.status}</span>}
  />
);

export default MessagesAdmin;

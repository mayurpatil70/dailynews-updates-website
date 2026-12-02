import React from 'react';
import { useSite } from '../../context/SiteContext';
import CrudPage from '../CrudPage';
import { districtBySlug } from '../../data/constants';
import { formatDate } from '../../utils/format';
import { allDistrictOptions, bloodGroupOptions, yes } from './options';

const statusBadge = { pending: 'text-bg-warning', approved: 'text-bg-success', rejected: 'text-bg-secondary' };
const districtOpts = [...allDistrictOptions, { value: 'other', label: 'Other (outside Uttarakhand)' }];

/** Shows answers to extra (custom) form fields using the labels from the Form Builder. */
const Answers = ({ extra, fields }) => {
  const entries = Object.entries(extra || {});
  if (!entries.length) return <span className="text-muted small">—</span>;
  return (
    <ul className="list-unstyled small mb-0">
      {entries.map(([k, v]) => {
        const f = fields.find((x) => x.key === k);
        const opt = f && f.options ? f.options.find((o) => o.value === v) : null;
        const shown = typeof v === 'boolean' ? (v ? 'Yes' : 'No') : opt ? opt.label_en || opt.label_hi : String(v);
        return <li key={k}><span className="text-muted">{(f && (f.label_en || f.label_hi)) || k}:</span> {shown}</li>;
      })}
    </ul>
  );
};

const DonorsAdmin = () => {
  const { settings } = useSite();
  const formFields = (settings.donorForm && settings.donorForm.fields) || [];
  return (
  <CrudPage
    resource="donors"
    title="Blood Donors"
    icon="bi-droplet-fill"
    description="All registrations submitted from the website form arrive here. Approve or reject registrations, update availability, activate/deactivate, edit or delete donors. Only approved + active donors are visible publicly."
    createLabel="Add donor"
    itemName={(r) => r.full_name || 'donor'}
    serverFilters={[
      { key: 'status', label: 'Status', options: [{ value: 'pending', label: 'Pending' }, { value: 'approved', label: 'Approved' }, { value: 'rejected', label: 'Rejected' }] },
      { key: 'group', label: 'Blood group', options: bloodGroupOptions },
      { key: 'district', label: 'District', options: districtOpts },
    ]}
    searchKeys={['full_name', 'area', 'mobile']}
    defaults={{ full_name: '', blood_group: '', district: 'pithoragarh', area: '', mobile: '', available: true, share_phone: false, consent: true, status: 'approved', is_active: true, notes: '', last_donation: '' }}
    toPayload={(f) => {
      const p = { ...f };
      delete p.extra;
      ['id', 'created_at', 'updated_at'].forEach((k) => delete p[k]);
      return p;
    }}
    fields={[
      { key: 'full_name', label: 'Full name', width: 'col-md-6', required: true },
      { key: 'blood_group', label: 'Blood group', type: 'select', options: bloodGroupOptions, width: 'col-md-3', required: true },
      { key: 'mobile', label: 'Mobile', width: 'col-md-3', required: true },
      { key: 'district', label: 'District', type: 'select', options: districtOpts, width: 'col-md-6', required: true },
      { key: 'area', label: 'Tehsil / City / Area', width: 'col-md-6', required: true },
      { key: 'status', label: 'Status', type: 'select', placeholder: false, options: [{ value: 'pending', label: 'Pending' }, { value: 'approved', label: 'Approved' }, { value: 'rejected', label: 'Rejected' }], width: 'col-md-4' },
      { key: 'last_donation', label: 'Last donation date', type: 'date', width: 'col-md-4' },
      { key: 'available', label: 'Available to donate', type: 'bool', width: 'col-md-4' },
      { key: 'is_active', label: 'Active', type: 'bool', width: 'col-md-4' },
      { key: 'share_phone', label: 'Donor agreed to show phone publicly', type: 'bool', width: 'col-md-4' },
      { key: 'consent', label: 'Consent given', type: 'bool', width: 'col-md-4' },
      { key: 'notes', label: 'Internal notes (never public)', type: 'textarea', rows: 2 },
    ]}
    columns={[
      { label: 'Group', render: (r) => <span className="badge text-bg-danger fs-6">{r.blood_group}</span> },
      { label: 'Donor', render: (r) => (
        <div>
          <div className="fw-semibold">{r.full_name}</div>
          <div className="small"><a href={`tel:+91${r.mobile}`}>{r.mobile}</a>{r.share_phone ? ' · public' : ' · hidden'}</div>
        </div>
      ) },
      { label: 'Location', render: (r) => <span className="small">{r.area}, {districtBySlug(r.district)?.en || 'Other'}</span> },
      { label: 'Form answers', render: (r) => <Answers extra={r.extra} fields={formFields} /> },
      { label: 'Status', render: (r) => <span className={`badge ${statusBadge[r.status]}`}>{r.status}</span> },
      { label: 'Available', render: (r, h) => <button type="button" className="btn btn-sm p-0 border-0 bg-transparent" title="Toggle availability" onClick={() => h.patch(r, { available: !r.available }, 'Availability updated')}>{yes(r.available)}</button> },
      { label: 'Active', render: (r, h) => <button type="button" className="btn btn-sm p-0 border-0 bg-transparent" title="Toggle active" onClick={() => h.patch(r, { is_active: !r.is_active }, r.is_active ? 'Donor deactivated' : 'Donor activated')}>{yes(r.is_active)}</button> },
      { label: 'Registered', render: (r) => <span className="small text-nowrap">{formatDate(r.created_at, 'en')}</span> },
    ]}
    rowActions={(r, h) => (
      <>
        {r.status !== 'approved' && (
          <button type="button" className="btn btn-sm btn-success" onClick={() => h.patch(r, { status: 'approved' }, 'Donor approved')} title="Approve" data-testid="approve-donor">
            <i className="bi bi-check-lg"></i>
          </button>
        )}
        {r.status !== 'rejected' && (
          <button type="button" className="btn btn-sm btn-outline-secondary ms-1" onClick={() => h.patch(r, { status: 'rejected' }, 'Donor rejected')} title="Reject">
            <i className="bi bi-x-lg"></i>
          </button>
        )}
      </>
    )}
  />
  );
};

export default DonorsAdmin;

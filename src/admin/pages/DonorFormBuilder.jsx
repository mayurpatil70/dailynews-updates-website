import React, { useEffect, useState } from 'react';
import { api } from '../../api/client';
import { useAdmin } from '../AdminContext';
import { useSite } from '../../context/SiteContext';

const CORE = ['full_name', 'district', 'blood_group', 'mobile', 'consent'];
const FIXED_TYPE = [...CORE, 'area', 'available', 'share_phone'];
const TYPES = [
  { value: 'text', label: 'Short text' },
  { value: 'textarea', label: 'Long text' },
  { value: 'number', label: 'Number' },
  { value: 'tel', label: 'Phone number' },
  { value: 'select', label: 'Dropdown (choose one)' },
  { value: 'radio', label: 'Radio buttons (choose one)' },
  { value: 'checkbox', label: 'Checkbox (yes / consent)' },
  { value: 'district', label: 'District list' },
  { value: 'bloodgroup', label: 'Blood group buttons' },
];
const typeLabel = (v) => TYPES.find((t) => t.value === v)?.label || v;
const toKey = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^[^a-z]+/, '').slice(0, 40);

/** Admin builder for the public blood donor registration form (Hindi + English). */
const DonorFormBuilder = () => {
  const { notify } = useAdmin();
  const { refresh } = useSite();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api('/api/admin/settings', { admin: true }).then((s) => setForm(s.donorForm)).catch((e) => notify(e.message, 'danger'));
  }, [notify]);

  if (!form) return <div className="p-4"><span className="spinner-border spinner-border-sm text-danger me-2"></span>Loading…</div>;

  const setMeta = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setFieldAt = (i, patch) => setForm((f) => ({ ...f, fields: f.fields.map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
  const move = (i, d) => setForm((f) => {
    const arr = [...f.fields];
    const j = i + d;
    if (j < 0 || j >= arr.length) return f;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    return { ...f, fields: arr };
  });
  const removeAt = (i) => {
    const fl = form.fields[i];
    if (!window.confirm(`Remove the field “${fl.label_en || fl.key}” from the form?`)) return;
    setForm((f) => ({ ...f, fields: f.fields.filter((_, j) => j !== i) }));
  };
  const add = () => {
    const used = new Set(form.fields.map((x) => x.key));
    let n = form.fields.length + 1;
    while (used.has(`field_${n}`)) n += 1;
    setForm((f) => ({
      ...f,
      fields: [...f.fields, { key: `field_${n}`, type: 'text', required: false, label_hi: '', label_en: '', placeholder_hi: '', placeholder_en: '', isNew: true }],
    }));
  };
  const setOpt = (i, oi, patch) => setFieldAt(i, { options: form.fields[i].options.map((o, j) => (j === oi ? { ...o, ...patch } : o)) });
  const addOpt = (i) => setFieldAt(i, { options: [...(form.fields[i].options || []), { value: `option_${(form.fields[i].options || []).length + 1}`, label_hi: '', label_en: '' }] });
  const delOpt = (i, oi) => setFieldAt(i, { options: form.fields[i].options.filter((_, j) => j !== oi) });

  const save = async () => {
    const keys = form.fields.map((f) => f.key);
    if (keys.some((k) => !/^[a-z][a-z0-9_]{1,39}$/.test(k))) {
      notify('Each field ID must start with a letter and use only a–z, 0–9 and _ (2–40 characters).', 'danger');
      return;
    }
    if (new Set(keys).size !== keys.length) {
      notify('Two fields have the same ID — please make them unique.', 'danger');
      return;
    }
    const bad = form.fields.find((f) => (f.type === 'select' || f.type === 'radio') && !(f.options || []).length);
    if (bad) {
      notify(`“${bad.label_en || bad.key}” needs at least one option.`, 'danger');
      return;
    }
    setSaving(true);
    try {
      const clean = { ...form, fields: form.fields.map(({ isNew, ...f }) => f) };
      const s = await api('/api/admin/settings', { method: 'PUT', admin: true, body: { donorForm: clean } });
      setForm(s.donorForm);
      notify('Donor form saved to database ✓ — live on the website now');
      refresh();
    } catch (e) {
      notify(e.message, 'danger');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-page" data-testid="admin-donor-form">
      <div className="admin-page-head">
        <div>
          <h1 className="admin-title"><i className="bi bi-ui-checks me-2"></i>Blood Donor Form Builder</h1>
          <p className="text-muted small mb-0">
            Add, edit, reorder or remove fields, placeholders and options in Hindi and English. Name, district, blood group, mobile and the main consent are required for the donor directory, so they can be renamed but not removed.
          </p>
        </div>
        <div className="d-flex gap-2">
          <a href="/blood-donors#register" target="_blank" rel="noreferrer" className="btn btn-outline-secondary"><i className="bi bi-eye me-1"></i>Preview</a>
          <button type="button" className="btn btn-danger" onClick={save} disabled={saving} data-testid="form-save">{saving ? 'Saving…' : <><i className="bi bi-check2-circle me-1"></i>Save form</>}</button>
        </div>
      </div>

      <section className="admin-card mb-3">
        <h2 className="admin-card-title">Form heading</h2>
        <div className="row g-3">
          <div className="col-md-6"><label className="form-label" htmlFor="fb-th">Title – Hindi</label><input id="fb-th" className="form-control" value={form.title_hi} onChange={(e) => setMeta('title_hi', e.target.value)} /></div>
          <div className="col-md-6"><label className="form-label" htmlFor="fb-te">Title – English</label><input id="fb-te" className="form-control" value={form.title_en} onChange={(e) => setMeta('title_en', e.target.value)} /></div>
          <div className="col-md-6"><label className="form-label" htmlFor="fb-sh">Subtitle – Hindi</label><input id="fb-sh" className="form-control" value={form.subtitle_hi} onChange={(e) => setMeta('subtitle_hi', e.target.value)} /></div>
          <div className="col-md-6"><label className="form-label" htmlFor="fb-se">Subtitle – English</label><input id="fb-se" className="form-control" value={form.subtitle_en} onChange={(e) => setMeta('subtitle_en', e.target.value)} /></div>
        </div>
      </section>

      {form.fields.map((f, i) => {
        const core = CORE.includes(f.key);
        const fixed = FIXED_TYPE.includes(f.key);
        const hasOptions = f.type === 'select' || f.type === 'radio';
        const hasPlaceholder = ['text', 'textarea', 'number', 'tel', 'select'].includes(f.type);
        return (
          <section key={i} className="admin-card mb-2 builder-field" data-testid={`builder-field-${f.key}`}>
            <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
              <span className="badge text-bg-dark">{i + 1}</span>
              <strong>{f.label_en || f.label_hi || 'New field'}</strong>
              <span className="badge text-bg-light border">{typeLabel(f.type)}</span>
              {core && <span className="badge text-bg-warning">Required for directory</span>}
              <div className="ms-auto d-flex gap-1">
                <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up"><i className="bi bi-arrow-up"></i></button>
                <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => move(i, 1)} disabled={i === form.fields.length - 1} aria-label="Move down"><i className="bi bi-arrow-down"></i></button>
                <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => removeAt(i)} disabled={core} title={core ? 'This field is needed for the donor directory' : 'Remove field'} aria-label={`Remove ${f.label_en || f.key}`}><i className="bi bi-trash"></i></button>
              </div>
            </div>
            <div className="row g-2">
              <div className="col-md-3">
                <label className="form-label small">Field ID</label>
                <input aria-label="Field ID" className="form-control form-control-sm" value={f.key} disabled={!f.isNew} onChange={(e) => setFieldAt(i, { key: toKey(e.target.value) })} />
              </div>
              <div className="col-md-3">
                <label className="form-label small">Type</label>
                <select aria-label="Type" className="form-select form-select-sm" value={f.type} disabled={fixed} onChange={(e) => setFieldAt(i, { type: e.target.value, options: ['select', 'radio'].includes(e.target.value) ? f.options || [] : undefined })}>
                  {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              <div className="col-md-3 d-flex align-items-end">
                <div className="form-check form-switch">
                  <input id={`req-${i}`} type="checkbox" role="switch" className="form-check-input" checked={!!f.required} disabled={core} onChange={(e) => setFieldAt(i, { required: e.target.checked })} />
                  <label htmlFor={`req-${i}`} className="form-check-label small">Required</label>
                </div>
              </div>
              {f.type === 'number' && (
                <div className="col-md-3 d-flex gap-2">
                  <div><label className="form-label small">Min</label><input type="number" className="form-control form-control-sm" value={f.min ?? ''} onChange={(e) => setFieldAt(i, { min: e.target.value === '' ? undefined : Number(e.target.value) })} /></div>
                  <div><label className="form-label small">Max</label><input type="number" className="form-control form-control-sm" value={f.max ?? ''} onChange={(e) => setFieldAt(i, { max: e.target.value === '' ? undefined : Number(e.target.value) })} /></div>
                </div>
              )}
              <div className="col-md-6">
                <label className="form-label small">Label – Hindi</label>
                {f.type === 'checkbox'
                  ? <textarea aria-label="Label – Hindi" className="form-control form-control-sm" rows={2} value={f.label_hi} onChange={(e) => setFieldAt(i, { label_hi: e.target.value })} />
                  : <input aria-label="Label – Hindi" className="form-control form-control-sm" value={f.label_hi} onChange={(e) => setFieldAt(i, { label_hi: e.target.value })} />}
              </div>
              <div className="col-md-6">
                <label className="form-label small">Label – English</label>
                {f.type === 'checkbox'
                  ? <textarea aria-label="Label – English" className="form-control form-control-sm" rows={2} value={f.label_en} onChange={(e) => setFieldAt(i, { label_en: e.target.value })} />
                  : <input aria-label="Label – English" className="form-control form-control-sm" value={f.label_en} onChange={(e) => setFieldAt(i, { label_en: e.target.value })} />}
              </div>
              {hasPlaceholder && (
                <>
                  <div className="col-md-6"><label className="form-label small">Placeholder – Hindi</label><input aria-label="Placeholder – Hindi" className="form-control form-control-sm" value={f.placeholder_hi || ''} onChange={(e) => setFieldAt(i, { placeholder_hi: e.target.value })} /></div>
                  <div className="col-md-6"><label className="form-label small">Placeholder – English</label><input aria-label="Placeholder – English" className="form-control form-control-sm" value={f.placeholder_en || ''} onChange={(e) => setFieldAt(i, { placeholder_en: e.target.value })} /></div>
                </>
              )}
              {hasOptions && (
                <div className="col-12">
                  <label className="form-label small">Options (values)</label>
                  {(f.options || []).map((o, oi) => (
                    <div key={oi} className="row g-1 mb-1 align-items-center">
                      <div className="col-md-2"><input className="form-control form-control-sm" placeholder="value" value={o.value} disabled={f.key === 'available' && ['yes', 'no'].includes(o.value)} onChange={(e) => setOpt(i, oi, { value: toKey(e.target.value) || e.target.value })} /></div>
                      <div className="col-md-5"><input className="form-control form-control-sm" placeholder="Label – Hindi" value={o.label_hi} onChange={(e) => setOpt(i, oi, { label_hi: e.target.value })} /></div>
                      <div className="col-md-4"><input className="form-control form-control-sm" placeholder="Label – English" value={o.label_en} onChange={(e) => setOpt(i, oi, { label_en: e.target.value })} /></div>
                      <div className="col-md-1"><button type="button" className="btn btn-sm btn-outline-danger w-100" onClick={() => delOpt(i, oi)} disabled={f.key === 'available' && ['yes', 'no'].includes(o.value)} aria-label="Remove option"><i className="bi bi-x"></i></button></div>
                    </div>
                  ))}
                  <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => addOpt(i)}><i className="bi bi-plus"></i> Add option</button>
                </div>
              )}
            </div>
          </section>
        );
      })}

      <div className="d-flex justify-content-between mt-3">
        <button type="button" className="btn btn-outline-danger" onClick={add} data-testid="form-add-field"><i className="bi bi-plus-lg me-1"></i>Add field</button>
        <button type="button" className="btn btn-danger" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save form'}</button>
      </div>
    </div>
  );
};

export default DonorFormBuilder;

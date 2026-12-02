import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../../api/client';
import { useLanguage } from '../../context/LanguageContext';
import { useSite } from '../../context/SiteContext';
import { BLOOD_GROUPS, DISTRICTS } from '../../data/constants';
import { pick } from '../../utils/format';

const normalizeMobile = (m) => String(m || '').replace(/[\s()-]/g, '').replace(/^\+?91(?=\d{10}$)/, '').replace(/^0(?=\d{10}$)/, '');

export function initialValues(fields, defaultGroup = '') {
  const v = { website: '' };
  fields.forEach((f) => {
    if (f.type === 'checkbox') v[f.key] = false;
    else if (f.type === 'district') v[f.key] = 'pithoragarh';
    else if (f.type === 'bloodgroup') v[f.key] = defaultGroup;
    else if (f.key === 'available') v[f.key] = 'yes';
    else v[f.key] = '';
  });
  return v;
}

/** Client-side validation mirroring server/donorForm.js. Returns { key: message }. */
export function validateValues(fields, values, t) {
  const e = {};
  fields.forEach((f) => {
    const v = values[f.key];
    const empty = v === undefined || v === null || (typeof v === 'string' && !v.trim());
    if (f.type === 'checkbox') {
      if (f.required && v !== true) e[f.key] = t('required');
    } else if (f.type === 'tel') {
      if ((f.key === 'mobile' || !empty) && !/^[6-9]\d{9}$/.test(normalizeMobile(v))) e[f.key] = t('bloodMobileInvalid');
    } else if (f.required && empty) {
      e[f.key] = t('required');
    } else if (f.type === 'number' && !empty) {
      const n = Number(v);
      if (!Number.isFinite(n)) e[f.key] = t('required');
      else if (f.min !== undefined && n < f.min) e[f.key] = t('bloodMin', { n: f.min });
      else if (f.max !== undefined && n > f.max) e[f.key] = t('bloodMax', { n: f.max });
    } else if (f.key === 'full_name' && String(v || '').trim().length < 2) {
      e[f.key] = t('required');
    }
  });
  return e;
}

/** Blood donor registration form — fields, labels and placeholders come from the admin Form Builder. */
const DonorForm = ({ defaultGroup = '', onDone }) => {
  const { language, t } = useLanguage();
  const { settings } = useSite();
  const form = settings.donorForm;
  const fields = useMemo(() => (form && Array.isArray(form.fields) ? form.fields : []), [form]);
  const [values, setValues] = useState(() => initialValues(fields, defaultGroup));
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ busy: false, ok: false, error: '' });

  // The form definition arrives with the site settings (possibly after first render, or after an admin edit):
  // make sure every field has its default value.
  useEffect(() => {
    setValues((cur) => {
      const init = initialValues(fields, defaultGroup);
      const next = { ...init };
      Object.keys(init).forEach((k) => {
        if (cur[k] !== undefined && cur[k] !== '') next[k] = cur[k];
      });
      return next;
    });
  }, [fields, defaultGroup]);

  if (!fields.length) return <p className="text-muted">{t('bloodFormLoading')}</p>;

  const set = (key, v) => {
    setValues((x) => ({ ...x, [key]: v }));
    setErrors((x) => ({ ...x, [key]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = validateValues(fields, values, t);
    setErrors(errs);
    if (Object.keys(errs).length) {
      setStatus({ busy: false, ok: false, error: t('bloodFixErrors') });
      return;
    }
    setStatus({ busy: true, ok: false, error: '' });
    try {
      const body = { ...values };
      fields.forEach((f) => {
        if (f.type === 'tel' && body[f.key]) body[f.key] = normalizeMobile(body[f.key]);
      });
      await api('/api/donors', { method: 'POST', body });
      setStatus({ busy: false, ok: true, error: '' });
      setValues(initialValues(fields, defaultGroup));
      if (onDone) onDone();
    } catch (err) {
      const det = err.details || {};
      const mapped = {};
      Object.entries(det).forEach(([k, m]) => (mapped[k] = typeof m === 'object' ? m[language] || m.en : m));
      setErrors(mapped);
      setStatus({ busy: false, ok: false, error: err.message });
    }
  };

  if (status.ok) {
    return (
      <div className="alert alert-success d-flex gap-2 align-items-start" role="status" data-testid="donor-success">
        <i className="bi bi-check-circle-fill fs-4"></i>
        <div>
          <div>{t('bloodThanks')}</div>
          <button type="button" className="btn btn-link p-0 mt-1" onClick={() => setStatus({ busy: false, ok: false, error: '' })}>+ {t('bloodRegister')}</button>
        </div>
      </div>
    );
  }

  const renderField = (f) => {
    const id = `donor-${f.key}`;
    const label = pick(f, 'label', language);
    const ph = pick(f, 'placeholder', language);
    const err = errors[f.key];
    const v = values[f.key];
    const inv = err ? 'is-invalid' : '';
    const req = f.required ? <span className="text-danger"> *</span> : null;
    const feedback = err ? <div className="invalid-feedback d-block">{err}</div> : null;

    switch (f.type) {
      case 'checkbox':
        return (
          <div className="donor-check">
            <input id={id} type="checkbox" className={`form-check-input ${inv}`} checked={!!v} onChange={(e) => set(f.key, e.target.checked)} />
            <label htmlFor={id} className="form-check-label">{label}{req}</label>
            {feedback}
          </div>
        );
      case 'bloodgroup':
        return (
          <fieldset>
            <legend className="donor-label">{label}{req}</legend>
            <div className="bg-btn-grid" role="radiogroup" aria-label={label}>
              {BLOOD_GROUPS.map((g) => (
                <button key={g.code} type="button" role="radio" aria-checked={v === g.code} className={`bg-btn ${v === g.code ? 'active' : ''}`} onClick={() => set(f.key, g.code)}>
                  {g.code}
                </button>
              ))}
            </div>
            {feedback}
          </fieldset>
        );
      case 'district':
        return (
          <div>
            <label htmlFor={id} className="donor-label">{label}{req}</label>
            <select id={id} className={`form-select pill-input ${inv}`} value={v} onChange={(e) => set(f.key, e.target.value)}>
              <option value="">{t('selectOption')}</option>
              {DISTRICTS.map((d) => <option key={d.slug} value={d.slug}>{language === 'hi' ? d.hi : d.en}</option>)}
              <option value="other">{t('otherDistrict')}</option>
            </select>
            {feedback}
          </div>
        );
      case 'select':
        return (
          <div>
            <label htmlFor={id} className="donor-label">{label}{req}</label>
            <select id={id} className={`form-select pill-input ${inv}`} value={v} onChange={(e) => set(f.key, e.target.value)}>
              <option value="">{ph || t('selectOption')}</option>
              {(f.options || []).map((o) => <option key={o.value} value={o.value}>{pick(o, 'label', language)}</option>)}
            </select>
            {feedback}
          </div>
        );
      case 'radio':
        return (
          <fieldset>
            <legend className="donor-label">{label}{req}</legend>
            {(f.options || []).map((o) => (
              <div className="form-check donor-radio" key={o.value}>
                <input id={`${id}-${o.value}`} type="radio" name={id} className={`form-check-input ${inv}`} checked={v === o.value} onChange={() => set(f.key, o.value)} />
                <label htmlFor={`${id}-${o.value}`} className="form-check-label">{pick(o, 'label', language)}</label>
              </div>
            ))}
            {feedback}
          </fieldset>
        );
      case 'textarea':
        return (
          <div>
            <label htmlFor={id} className="donor-label">{label}{req}</label>
            <textarea id={id} className={`form-control donor-textarea ${inv}`} rows={3} placeholder={ph} value={v} onChange={(e) => set(f.key, e.target.value)} maxLength={1000} />
            {feedback}
          </div>
        );
      default:
        return (
          <div>
            <label htmlFor={id} className="donor-label">{label}{req}</label>
            <input
              id={id}
              type={f.type === 'number' ? 'number' : f.type === 'tel' ? 'tel' : 'text'}
              inputMode={f.type === 'tel' || f.type === 'number' ? 'numeric' : undefined}
              min={f.min}
              max={f.max}
              maxLength={f.type === 'tel' ? 14 : 200}
              className={`form-control pill-input ${inv}`}
              placeholder={ph}
              value={v}
              onChange={(e) => set(f.key, e.target.value)}
              autoComplete={f.key === 'full_name' ? 'name' : f.key === 'mobile' ? 'tel-national' : 'off'}
            />
            {feedback}
          </div>
        );
    }
  };

  return (
    <form onSubmit={submit} noValidate className="donor-form" data-testid="donor-form">
      <h2 className="donor-form-title">{pick(form, 'title', language)}</h2>
      {pick(form, 'subtitle', language) && <p className="donor-form-sub">{pick(form, 'subtitle', language)}</p>}
      {fields.map((f, i) => (
        <div key={f.key} className={`donor-field ${f.type === 'checkbox' && fields[i - 1] && fields[i - 1].type !== 'checkbox' ? 'donor-field-sep' : ''}`}>
          {renderField(f)}
        </div>
      ))}
      <input type="text" name="website" value={values.website} onChange={(e) => set('website', e.target.value)} tabIndex={-1} autoComplete="off" className="hp-field" aria-hidden="true" />
      {status.error && <div className="alert alert-danger mt-3 mb-0 py-2">{status.error}</div>}
      <button type="submit" className="btn btn-dark pill-btn w-100 mt-3" disabled={status.busy} data-testid="donor-submit">
        <i className="bi bi-droplet-fill me-1"></i>{status.busy ? t('bloodSubmitting') : t('bloodSubmit')}
      </button>
    </form>
  );
};

export default DonorForm;

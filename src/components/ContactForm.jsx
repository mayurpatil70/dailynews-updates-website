import React, { useRef, useState } from 'react';
import { api } from '../api/client';
import { useLanguage } from '../context/LanguageContext';

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i;
const normalizeMobile = (m) => {
  let s = String(m || '').replace(/[\s()-]/g, '');
  if (s.startsWith('+91')) s = s.slice(3);
  else if (s.length === 12 && s.startsWith('91')) s = s.slice(2);
  else if (s.length === 11 && s.startsWith('0')) s = s.slice(1);
  return s;
};

/** Client-side validation (the API repeats every check). Returns { field: messageKey }. */
export function validateContact(form) {
  const errors = {};
  const name = form.name.trim();
  if (name.length < 2 || name.length > 80) errors.name = 'errNameRequired';
  if (form.email.trim() && !EMAIL_RE.test(form.email.trim())) errors.email = 'errEmailInvalid';
  if (form.phone.trim() && !/^[6-9]\d{9}$/.test(normalizeMobile(form.phone))) errors.phone = 'errPhoneInvalid';
  if (!form.email.trim() && !form.phone.trim()) errors.email = 'errEmailOrPhone';
  if (form.message.trim().length < 10) errors.message = 'errMessageShort';
  if (form.message.trim().length > 3000) errors.message = 'errMessageLong';
  return errors;
}

const SERVER_FIELD_KEYS = { name: 'errNameRequired', email: 'errEmailInvalid', phone: 'errPhoneInvalid', message: 'errMessageShort' };

/**
 * Contact / advertising enquiry form → Admin → Messages.
 * Spam protection: hidden honeypot field, minimum fill time and a per-IP limit on the server.
 */
const ContactForm = ({ kind = 'contact', title }) => {
  const { t } = useLanguage();
  const startedAt = useRef(Date.now());
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '', website: '' });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [status, setStatus] = useState({ state: 'idle', message: '' });

  const set = (k) => (e) => {
    const next = { ...form, [k]: e.target.value };
    setForm(next);
    if (touched[k] || errors[k]) setErrors(validateContact(next));
  };
  const blur = (k) => () => {
    setTouched((x) => ({ ...x, [k]: true }));
    setErrors(validateContact(form));
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = validateContact(form);
    setErrors(errs);
    setTouched({ name: true, email: true, phone: true, message: true });
    if (Object.keys(errs).length) {
      setStatus({ state: 'error', message: t('formFixErrors') });
      return;
    }
    setStatus({ state: 'sending', message: '' });
    try {
      await api('/api/contact', { method: 'POST', body: { ...form, kind, elapsed: Date.now() - startedAt.current } });
      setStatus({ state: 'sent', message: t('messageSent') });
      setForm({ name: '', email: '', phone: '', subject: '', message: '', website: '' });
      setTouched({});
    } catch (err) {
      if (err.details) {
        const mapped = {};
        Object.keys(err.details).forEach((k) => { mapped[k] = SERVER_FIELD_KEYS[k] || 'formFixErrors'; });
        setErrors(mapped);
      }
      setStatus({ state: 'error', message: err.message || t('error') });
    }
  };

  const fieldClass = (k) => `form-control ${errors[k] && touched[k] ? 'is-invalid' : ''}`;
  const err = (k) => errors[k] && touched[k] && <div className="invalid-feedback" id={`${kind}-${k}-err`}>{t(errors[k])}</div>;
  const id = (k) => `${kind}-${k}`;

  return (
    <form className="widget" onSubmit={submit} noValidate data-testid={`${kind}-form`}>
      <h2 className="widget-title"><i className="bi bi-chat-dots-fill"></i>{title || t('contactFormTitle')}</h2>
      {status.state === 'sent' && <div className="alert alert-success" role="status" data-testid="contact-success"><i className="bi bi-check-circle-fill me-2"></i>{status.message}</div>}
      {status.state === 'error' && <div className="alert alert-danger" role="alert">{status.message}</div>}
      {/* honeypot — hidden from people, bots fill it */}
      <div className="hp-field" aria-hidden="true">
        <label htmlFor={id('website')}>Website</label>
        <input id={id('website')} tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} />
      </div>
      <div className="mb-3">
        <label htmlFor={id('name')} className="form-label">{t('yourName')} *</label>
        <input id={id('name')} className={fieldClass('name')} value={form.name} onChange={set('name')} onBlur={blur('name')} maxLength={80} autoComplete="name" required aria-invalid={!!(errors.name && touched.name)} aria-describedby={`${id('name')}-err`} />
        {err('name')}
      </div>
      <div className="row g-3 mb-3">
        <div className="col-sm-6">
          <label htmlFor={id('email')} className="form-label">{t('yourEmail')}</label>
          <input id={id('email')} type="email" className={fieldClass('email')} value={form.email} onChange={set('email')} onBlur={blur('email')} maxLength={200} autoComplete="email" aria-invalid={!!(errors.email && touched.email)} />
          {err('email')}
        </div>
        <div className="col-sm-6">
          <label htmlFor={id('phone')} className="form-label">{t('yourPhone')}</label>
          <input id={id('phone')} type="tel" inputMode="numeric" className={fieldClass('phone')} value={form.phone} onChange={set('phone')} onBlur={blur('phone')} maxLength={16} autoComplete="tel" placeholder="98XXXXXXXX" aria-invalid={!!(errors.phone && touched.phone)} />
          {err('phone')}
        </div>
      </div>
      <div className="mb-3">
        <label htmlFor={id('subject')} className="form-label">{kind === 'advertise' ? t('businessName') : t('subject')}</label>
        <input id={id('subject')} className="form-control" value={form.subject} onChange={set('subject')} maxLength={150} />
      </div>
      <div className="mb-3">
        <label htmlFor={id('message')} className="form-label">{t('message')} *</label>
        <textarea id={id('message')} className={fieldClass('message')} rows="5" value={form.message} onChange={set('message')} onBlur={blur('message')} maxLength={3000} required aria-invalid={!!(errors.message && touched.message)}></textarea>
        <div className="form-text text-end">{form.message.trim().length}/3000</div>
        {err('message')}
      </div>
      <button type="submit" className="btn btn-danger" disabled={status.state === 'sending'} data-testid="contact-submit">
        {status.state === 'sending'
          ? <><span className="spinner-border spinner-border-sm me-1"></span>{t('sending')}</>
          : <><i className="bi bi-send-fill me-1"></i>{t('sendMessage')}</>}
      </button>
    </form>
  );
};

export default ContactForm;

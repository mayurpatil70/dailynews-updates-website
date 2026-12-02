import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useSite } from '../context/SiteContext';
import { useSeo } from '../utils/seo';
import SocialIcons from '../components/SocialIcons';

const ContactPage = () => {
  const { language, t } = useLanguage();
  const { settings } = useSite();
  const hi = language === 'hi';
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  useSeo({ title: t('contactUs'), description: `${t('contactUs')} — Soar Samachar` });

  const submit = (e) => {
    e.preventDefault();
    const subject = encodeURIComponent(`Soar Samachar – message from ${form.name}`);
    const body = encodeURIComponent(`${form.message}\n\n${form.name} <${form.email}>`);
    window.location.href = `mailto:${settings.contactEmail}?subject=${subject}&body=${body}`;
  };

  return (
    <div className="container-xl py-5">
      <h1 className="fw-bold text-center mb-4">{t('contactUs')}</h1>
      <div className="row g-4 justify-content-center">
        <div className="col-lg-4">
          <div className="widget h-100">
            <h2 className="widget-title"><i className="bi bi-building"></i>{hi ? settings.siteNameHi : settings.siteNameEn}</h2>
            <ul className="list-unstyled contact-list">
              <li><i className="bi bi-geo-alt-fill"></i><div><strong>{t('address')}</strong><br />{hi ? settings.addressHi : settings.addressEn}</div></li>
              {settings.contactEmail && <li><i className="bi bi-envelope-fill"></i><div><strong>{t('email')}</strong><br /><a href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a></div></li>}
              {settings.contactPhone && <li><i className="bi bi-telephone-fill"></i><div><strong>{t('phone')}</strong><br /><a href={`tel:${settings.contactPhone}`}>{settings.contactPhone}</a></div></li>}
            </ul>
            <SocialIcons size="lg" />
          </div>
        </div>
        <div className="col-lg-6">
          <form className="widget" onSubmit={submit}>
            <h2 className="widget-title"><i className="bi bi-chat-dots-fill"></i>{t('contactFormTitle')}</h2>
            <div className="mb-3">
              <label htmlFor="c-name" className="form-label">{t('yourName')}</label>
              <input id="c-name" className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="mb-3">
              <label htmlFor="c-email" className="form-label">{t('yourEmail')}</label>
              <input id="c-email" type="email" className="form-control" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="mb-3">
              <label htmlFor="c-msg" className="form-label">{t('message')}</label>
              <textarea id="c-msg" className="form-control" rows="5" required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })}></textarea>
            </div>
            <button type="submit" className="btn btn-danger"><i className="bi bi-send-fill me-1"></i>{t('sendMessage')}</button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ContactPage;

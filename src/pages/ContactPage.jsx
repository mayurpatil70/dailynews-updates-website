import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useSite } from '../context/SiteContext';
import { useSeo } from '../utils/seo';
import SocialIcons from '../components/SocialIcons';
import ContactForm from '../components/ContactForm';

const ContactPage = () => {
  const { language, t } = useLanguage();
  const { settings } = useSite();
  const hi = language === 'hi';
  useSeo({
    title: t('contactUs'),
    description: hi ? `सोर समाचार से संपर्क करें – ${settings.addressHi}. ईमेल: ${settings.contactEmail || ''}` : `Contact Soar Samachar – ${settings.addressEn}. Email: ${settings.contactEmail || ''}`,
  });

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
              {settings.contactPhone && <li><i className="bi bi-telephone-fill"></i><div><strong>{t('phone')}</strong><br /><a href={`tel:${settings.contactPhone.replace(/[^+\d]/g, '')}`}>{settings.contactPhone}</a></div></li>}
            </ul>
            <SocialIcons size="lg" />
          </div>
        </div>
        <div className="col-lg-6">
          <ContactForm kind="contact" />
        </div>
      </div>
    </div>
  );
};

export default ContactPage;

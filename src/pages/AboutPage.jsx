import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useSite } from '../context/SiteContext';
import { useSeo } from '../utils/seo';
import { paragraphs } from '../utils/format';
import SocialIcons from '../components/SocialIcons';

const VALUES = {
  en: [
    ['bi-shield-check', 'Accuracy', 'Every story is verified before it is published.'],
    ['bi-balance-scale', 'Fairness', 'We report without bias or agenda.'],
    ['bi-heart-pulse', 'Public service', 'From district news to our blood donor network, we serve our community.'],
  ],
  hi: [
    ['bi-shield-check', 'सटीकता', 'हर खबर प्रकाशित करने से पहले सत्यापित की जाती है।'],
    ['bi-balance-scale', 'निष्पक्षता', 'हम बिना किसी पक्षपात या एजेंडे के रिपोर्टिंग करते हैं।'],
    ['bi-heart-pulse', 'जनसेवा', 'जिले की खबरों से लेकर रक्तदाता नेटवर्क तक, हम समाज की सेवा करते हैं।'],
  ],
};

const AboutPage = () => {
  const { language, t } = useLanguage();
  const { settings } = useSite();
  const hi = language === 'hi';
  useSeo({ title: t('aboutUs'), description: hi ? settings.aboutHi : settings.aboutEn });
  return (
    <div className="container-xl py-5">
      <div className="row justify-content-center">
        <div className="col-lg-9">
          <div className="text-center mb-4">
            <img src={settings.logoUrl || '/logo.png'} alt="" className="about-logo mb-3" width="96" height="96" />
            <h1 className="fw-bold">{hi ? settings.siteNameHi : settings.siteNameEn}</h1>
            <p className="lead text-danger fw-semibold">{hi ? settings.taglineHi : settings.taglineEn}</p>
          </div>
          <div className="widget p-4 p-md-5">
            <h2 className="sub-head">{t('aboutUs')}</h2>
            {paragraphs(hi ? settings.aboutHi : settings.aboutEn).map((p, i) => <p key={i} className="lh-lg">{p}</p>)}
            <div className="row g-3 my-3">
              {VALUES[language].map(([icon, title, text]) => (
                <div key={title} className="col-md-4">
                  <div className="value-card"><i className={`bi ${icon}`}></i><strong>{title}</strong><span>{text}</span></div>
                </div>
              ))}
            </div>
            <div className="d-flex flex-wrap gap-2 align-items-center">
              <Link to="/contact-us" className="btn btn-danger">{t('contactUs')}</Link>
              <SocialIcons size="lg" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AboutPage;

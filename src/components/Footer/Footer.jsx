import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useSite } from '../../context/SiteContext';
import SocialIcons from '../SocialIcons';

export const CREDIT_URL = 'https://linktr.ee/hackerfromhills';

/** Copyright line from Admin → Site Settings ("{year}" is replaced with the current year). */
export const copyrightLine = (text) =>
  String(text || '© {year} Soar Samachar. All Rights Reserved.').replace(/\{year\}/g, String(new Date().getFullYear()));

const Footer = () => {
  const { language, t } = useLanguage();
  const { settings } = useSite();
  const hi = language === 'hi';
  const phone = settings.contactPhone || '';
  const address = hi ? settings.addressHi : settings.addressEn;
  return (
    <footer className="site-footer" data-testid="site-footer">
      <div className="container-xl py-5">
        <div className="row g-4">
          <div className="col-lg-5">
            <Link to="/" className="d-flex align-items-center gap-3 text-decoration-none mb-3">
              <img src={settings.logoUrl || '/logo.png'} alt={`${settings.siteNameEn} logo`} className="footer-logo" width="56" height="56" loading="lazy" />
              <div>
                <div className="footer-brand">{hi ? settings.siteNameHi : settings.siteNameEn}</div>
                <div className="footer-tagline">{hi ? settings.taglineHi : settings.taglineEn}</div>
              </div>
            </Link>
            <h6 className="footer-head">{t('followUs')} :-</h6>
            <SocialIcons className="footer-social" size="lg" />
          </div>

          <div className="col-sm-6 col-lg-3">
            <h6 className="footer-head">{t('importantLinks')}</h6>
            <ul className="footer-links">
              <li><Link to="/about-us">{t('aboutUs')}</Link></li>
              <li><Link to="/contact-us">{t('contactUs')}</Link></li>
              <li><Link to="/advertise-with-us">{t('advertiseWithUs')}</Link></li>
              <li><Link to="/privacy-policy">{t('privacyPolicy')}</Link></li>
              <li><Link to="/disclaimer">{t('disclaimer')}</Link></li>
            </ul>
          </div>

          <div className="col-sm-6 col-lg-4">
            <h6 className="footer-head">{t('contactInfo')}</h6>
            <address className="footer-contact mb-0">
              {address && <div><i className="bi bi-geo-alt me-2"></i>{address}</div>}
              {settings.contactEmail && <div><i className="bi bi-envelope me-2"></i><a href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a></div>}
              {phone && <div><i className="bi bi-telephone me-2"></i><a href={`tel:${phone.replace(/[^+\d]/g, '')}`}>{phone}</a></div>}
            </address>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <div className="container-xl d-flex flex-wrap justify-content-between align-items-center gap-2 py-3">
          <div className="d-flex flex-column gap-1">
            <span data-testid="footer-copyright">{copyrightLine(settings.copyrightText)}</span>
            {settings.registrationNumber && (
              <span className="opacity-75" data-testid="footer-registration">{t('registrationNo')} :- {settings.registrationNumber}</span>
            )}
          </div>
          <div className="d-flex flex-column align-items-sm-end gap-1">
            <span className="footer-credit">
              {t('madeWithLove')} <span className="footer-heart" role="img" aria-label="love">❤️</span> {t('byTeam')}{' '}
              <a href={CREDIT_URL} target="_blank" rel="noopener noreferrer" data-testid="footer-credit">Team HackerFromHills</a>
            </span>
            <Link to="/terms-conditions" className="footer-mini-link">{t('terms')}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

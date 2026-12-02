import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useSite } from '../../context/SiteContext';
import { UTTARAKHAND_DISTRICTS } from '../../data/constants';
import SocialIcons from '../SocialIcons';

const Footer = () => {
  const { language, t } = useLanguage();
  const { settings, shows } = useSite();
  const hi = language === 'hi';
  return (
    <footer className="site-footer">
      <div className="container-xl py-5">
        <div className="row g-4">
          <div className="col-lg-4">
            <Link to="/" className="d-flex align-items-center gap-3 text-decoration-none mb-3">
              <img src={settings.logoUrl || '/logo.png'} alt="" className="footer-logo" width="56" height="56" />
              <div>
                <div className="footer-brand">{hi ? settings.siteNameHi : settings.siteNameEn}</div>
                <div className="footer-tagline">{hi ? settings.taglineHi : settings.taglineEn}</div>
              </div>
            </Link>
            <p className="footer-text">{hi ? settings.footerHi : settings.footerEn}</p>
            <h6 className="footer-head">{t('followUs')}</h6>
            <SocialIcons className="footer-social" size="lg" />
          </div>
          <div className="col-6 col-lg-2">
            <h6 className="footer-head">{t('sections')}</h6>
            <ul className="footer-links">
              <li><Link to="/category/national">{t('nav_national')}</Link></li>
              <li><Link to="/uttarakhand">{t('nav_uttarakhand')}</Link></li>
              <li><Link to="/pithoragarh">{t('nav_pithoragarh')}</Link></li>
              <li><Link to="/category/aapki-kalam">{t('nav_aapkiKalam')}</Link></li>
              <li><Link to="/category/explainer">{t('nav_explainer')}</Link></li>
              <li><Link to="/blood-donors">{t('nav_bloodDonors')}</Link></li>
            </ul>
          </div>
          <div className="col-6 col-lg-2">
            <h6 className="footer-head">{t('nav_soarSpecial')}</h6>
            <ul className="footer-links">
              {shows.map((s) => (
                <li key={s.slug}><Link to={`/soar-special/${s.slug}`}>{hi ? s.name_hi : s.name_en}</Link></li>
              ))}
            </ul>
            <h6 className="footer-head mt-3">{t('quickLinks')}</h6>
            <ul className="footer-links">
              <li><Link to="/about-us">{t('aboutUs')}</Link></li>
              <li><Link to="/contact-us">{t('contactUs')}</Link></li>
              <li><Link to="/privacy-policy">{t('privacyPolicy')}</Link></li>
              <li><Link to="/terms-conditions">{t('terms')}</Link></li>
            </ul>
          </div>
          <div className="col-lg-4">
            <h6 className="footer-head">{t('districts')}</h6>
            <div className="footer-districts">
              <Link to="/pithoragarh">{hi ? 'पिथौरागढ़' : 'Pithoragarh'}</Link>
              {UTTARAKHAND_DISTRICTS.map((d) => (
                <Link key={d.slug} to={`/uttarakhand/${d.slug}`}>{hi ? d.hi : d.en}</Link>
              ))}
            </div>
            <div className="footer-contact mt-3">
              {(hi ? settings.addressHi : settings.addressEn) && <div><i className="bi bi-geo-alt me-2"></i>{hi ? settings.addressHi : settings.addressEn}</div>}
              {settings.contactEmail && <div><i className="bi bi-envelope me-2"></i><a href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a></div>}
              {settings.contactPhone && <div><i className="bi bi-telephone me-2"></i><a href={`tel:${settings.contactPhone}`}>{settings.contactPhone}</a></div>}
            </div>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <div className="container-xl d-flex flex-wrap justify-content-between gap-2 py-3">
          <span>© {new Date().getFullYear()} {settings.siteNameEn} ({settings.siteNameHi}). {t('allRightsReserved')}</span>
          <span className="opacity-75">{settings.taglineHi}</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { useSite } from '../../context/SiteContext';
import { UTTARAKHAND_DISTRICTS, SHOW_META } from '../../data/constants';
import { pick } from '../../utils/format';
import LanguageToggle from '../LanguageToggle';

const Dropdown = ({ id, label, to, open, setOpen, children }) => {
  const ref = useRef(null);
  const isOpen = open === id;
  useEffect(() => {
    if (!isOpen) return undefined;
    const onDoc = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(null);
    };
    const onKey = (e) => e.key === 'Escape' && setOpen(null);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [isOpen, setOpen]);
  return (
    <div className="nav-dd" ref={ref} onMouseEnter={() => setOpen(id)} onMouseLeave={() => setOpen(null)}>
      <NavLink to={to} className="nav-item-link nav-dd-toggle" onClick={() => setOpen(null)}>
        {label}
      </NavLink>
      <button
        type="button"
        className="nav-dd-caret"
        aria-label={label}
        aria-expanded={isOpen}
        onClick={() => setOpen(isOpen ? null : id)}
      >
        <i className={`bi bi-chevron-down ${isOpen ? 'rot' : ''}`}></i>
      </button>
      {isOpen && <div className="nav-dd-menu" role="menu">{children}</div>}
    </div>
  );
};

const Navbar = () => {
  const { language, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const { settings, shows } = useSite();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [open, setOpen] = useState(null);
  const [mobileSub, setMobileSub] = useState(null);
  const [term, setTerm] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMobileOpen(false);
    setOpen(null);
  }, [location.pathname]);

  const siteName = language === 'hi' ? settings.siteNameHi : settings.siteNameEn;
  const otherName = language === 'hi' ? settings.siteNameEn : settings.siteNameHi;
  const tagline = language === 'hi' ? settings.taglineHi : settings.taglineEn;
  const districtName = (d) => (language === 'hi' ? d.hi : d.en);
  const close = () => setOpen(null);

  const onSearch = (e) => {
    e.preventDefault();
    if (term.trim()) {
      navigate(`/search?q=${encodeURIComponent(term.trim())}`);
      setTerm('');
    }
  };

  return (
    <nav className="site-navbar sticky-top" aria-label="Main">
      <div className="container-xl d-flex align-items-center">
        <Link to="/" className="brand" aria-label={settings.siteNameEn}>
          <img src={settings.logoUrl || '/logo.png'} alt={`${settings.siteNameEn} logo`} className="brand-logo" width="48" height="48" />
          <span className="brand-text">
            <span className="brand-name">{siteName}</span>
            <span className="brand-tagline">{tagline}</span>
            <span className="visually-hidden">{otherName}</span>
          </span>
        </Link>

        <div className="nav-links d-none d-xl-flex">
          <NavLink to="/" end className="nav-item-link">{t('nav_home')}</NavLink>
          <NavLink to="/category/national" className="nav-item-link">{t('nav_national')}</NavLink>
          <Dropdown id="uk" label={t('nav_uttarakhand')} to="/uttarakhand" open={open} setOpen={setOpen}>
            <Link to="/uttarakhand" className="nav-dd-item fw-bold" onClick={close}>{t('allUttarakhand')}</Link>
            <div className="nav-dd-grid">
              {UTTARAKHAND_DISTRICTS.map((d) => (
                <Link key={d.slug} to={`/uttarakhand/${d.slug}`} className="nav-dd-item" onClick={close}>{districtName(d)}</Link>
              ))}
            </div>
          </Dropdown>
          <NavLink to="/pithoragarh" className="nav-item-link">{t('nav_pithoragarh')}</NavLink>
          <NavLink to="/category/aapki-kalam" className="nav-item-link">{t('nav_aapkiKalam')}</NavLink>
          <NavLink to="/category/explainer" className="nav-item-link">{t('nav_explainer')}</NavLink>
          <Dropdown id="py" label={t('nav_paryatan')} to="/paryatan" open={open} setOpen={setOpen}>
            <Link to="/category/mandir" className="nav-dd-item" onClick={close}><i className="bi bi-bank me-2"></i>{t('mandir')}</Link>
            <Link to="/category/paryatan-sthal" className="nav-dd-item" onClick={close}><i className="bi bi-image-alt me-2"></i>{t('otherTouristPlaces')}</Link>
            <Link to="/paryatan" className="nav-dd-item fw-bold border-top" onClick={close}>{t('allParyatan')}</Link>
          </Dropdown>
          <Dropdown id="ss" label={t('nav_soarSpecial')} to="/soar-special" open={open} setOpen={setOpen}>
            {shows.map((s) => (
              <Link key={s.slug} to={`/soar-special/${s.slug}`} className="nav-dd-item" onClick={close}>
                <i className={`bi ${SHOW_META[s.slug]?.icon || 'bi-camera-reels'} me-2`}></i>{pick(s, 'name', language)}
              </Link>
            ))}
            <Link to="/soar-special" className="nav-dd-item fw-bold border-top" onClick={close}>{t('allShows')}</Link>
          </Dropdown>
        </div>

        <div className="nav-controls ms-auto">
          <LanguageToggle />
          <button type="button" className="nav-icon-btn" onClick={toggleTheme} aria-label={theme === 'dark' ? t('lightMode') : t('darkMode')} title={theme === 'dark' ? t('lightMode') : t('darkMode')}>
            <i className={`bi ${theme === 'dark' ? 'bi-sun-fill' : 'bi-moon-stars-fill'}`}></i>
          </button>
          <button type="button" className="nav-icon-btn d-xl-none" onClick={() => setMobileOpen((v) => !v)} aria-label={t('menu')} aria-expanded={mobileOpen}>
            <i className={`bi ${mobileOpen ? 'bi-x-lg' : 'bi-list'} fs-4`}></i>
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="mobile-menu d-xl-none">
          <form onSubmit={onSearch} className="mobile-search" role="search">
            <input type="search" value={term} onChange={(e) => setTerm(e.target.value)} placeholder={t('searchPlaceholder')} aria-label={t('searchPlaceholder')} />
            <button type="submit" aria-label={t('search')}><i className="bi bi-search"></i></button>
          </form>
          <NavLink to="/" end className="mobile-link">{t('nav_home')}</NavLink>
          <NavLink to="/category/national" className="mobile-link">{t('nav_national')}</NavLink>
          <div className="mobile-group">
            <button type="button" className="mobile-link w-100" onClick={() => setMobileSub(mobileSub === 'uk' ? null : 'uk')} aria-expanded={mobileSub === 'uk'}>
              {t('nav_uttarakhand')} <i className={`bi bi-chevron-down ms-auto ${mobileSub === 'uk' ? 'rot' : ''}`}></i>
            </button>
            {mobileSub === 'uk' && (
              <div className="mobile-sub">
                <Link to="/uttarakhand" className="mobile-chip fw-bold">{t('allUttarakhand')}</Link>
                {UTTARAKHAND_DISTRICTS.map((d) => (
                  <Link key={d.slug} to={`/uttarakhand/${d.slug}`} className="mobile-chip">{districtName(d)}</Link>
                ))}
              </div>
            )}
          </div>
          <NavLink to="/pithoragarh" className="mobile-link">{t('nav_pithoragarh')}</NavLink>
          <NavLink to="/category/aapki-kalam" className="mobile-link">{t('nav_aapkiKalam')}</NavLink>
          <NavLink to="/category/explainer" className="mobile-link">{t('nav_explainer')}</NavLink>
          <div className="mobile-group">
            <button type="button" className="mobile-link w-100" onClick={() => setMobileSub(mobileSub === 'py' ? null : 'py')} aria-expanded={mobileSub === 'py'}>
              {t('nav_paryatan')} <i className={`bi bi-chevron-down ms-auto ${mobileSub === 'py' ? 'rot' : ''}`}></i>
            </button>
            {mobileSub === 'py' && (
              <div className="mobile-sub">
                <Link to="/paryatan" className="mobile-chip fw-bold">{t('allParyatan')}</Link>
                <Link to="/category/mandir" className="mobile-chip">{t('mandir')}</Link>
                <Link to="/category/paryatan-sthal" className="mobile-chip">{t('otherTouristPlaces')}</Link>
              </div>
            )}
          </div>
          <div className="mobile-group">
            <button type="button" className="mobile-link w-100" onClick={() => setMobileSub(mobileSub === 'ss' ? null : 'ss')} aria-expanded={mobileSub === 'ss'}>
              {t('nav_soarSpecial')} <i className={`bi bi-chevron-down ms-auto ${mobileSub === 'ss' ? 'rot' : ''}`}></i>
            </button>
            {mobileSub === 'ss' && (
              <div className="mobile-sub">
                <Link to="/soar-special" className="mobile-chip fw-bold">{t('allShows')}</Link>
                {shows.map((s) => (
                  <Link key={s.slug} to={`/soar-special/${s.slug}`} className="mobile-chip">{pick(s, 'name', language)}</Link>
                ))}
              </div>
            )}
          </div>
          <NavLink to="/blood-donors" className="mobile-link mobile-blood"><i className="bi bi-droplet-fill me-2"></i>{t('nav_bloodDonors')}</NavLink>
        </div>
      )}
    </nav>
  );
};

export default Navbar;

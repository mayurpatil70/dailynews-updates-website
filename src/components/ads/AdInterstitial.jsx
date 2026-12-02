import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useSite } from '../../context/SiteContext';
import { adHref, takeNextAdIndex, useAds } from '../../context/AdsContext';
import { pick } from '../../utils/format';

/**
 * Full-screen advertisement shown whenever the reader opens a news story or moves to another section.
 * Shows for N seconds (admin setting, default 5) with an X to close; ads rotate one by one and loop.
 */
const AdInterstitial = () => {
  const { pathname } = useLocation();
  const { popupAds } = useAds();
  const { settings } = useSite();
  const { language, t } = useLanguage();
  const [ad, setAd] = useState(null);
  const [left, setLeft] = useState(0);
  const prevPath = useRef(pathname);
  const closeRef = useRef(null);
  const seconds = Math.max(1, parseInt(settings.adPopupSeconds, 10) || 5);
  const enabled = settings.adPopupEnabled !== false && settings.adsEnabled !== false;

  useEffect(() => {
    if (prevPath.current === pathname) return;
    prevPath.current = pathname;
    if (!enabled || !popupAds.length) return;
    const idx = takeNextAdIndex(popupAds.length);
    setAd(popupAds[idx]);
    setLeft(seconds);
  }, [pathname, enabled, popupAds, seconds]);

  const close = useCallback(() => setAd(null), []);

  useEffect(() => {
    if (!ad) return undefined;
    if (left <= 0) {
      close();
      return undefined;
    }
    const id = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [ad, left, close]);

  useEffect(() => {
    if (!ad) return undefined;
    const onKey = (e) => e.key === 'Escape' && close();
    document.addEventListener('keydown', onKey);
    document.body.classList.add('ad-open');
    if (closeRef.current) closeRef.current.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('ad-open');
    };
  }, [ad, close]);

  if (!ad) return null;
  const title = pick(ad, 'title', language);
  return (
    <div className="ad-pop" role="dialog" aria-modal="true" aria-label={t('adLabel')} data-testid="ad-popup" onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="ad-pop-card">
        <div className="ad-pop-top">
          <span className="ad-tag"><i className="bi bi-megaphone-fill me-1"></i>{t('adLabel')}{ad.ad_type === 'area' ? ` · ${t('adAreaAd')}` : ` · ${t('adPaidAd')}`}</span>
          <span className="ad-pop-timer" aria-live="polite" data-testid="ad-timer">{t('adClosesIn', { n: left })}</span>
          <button ref={closeRef} type="button" className="ad-pop-close" onClick={close} aria-label={t('adClose')} data-testid="ad-close">
            <i className="bi bi-x-lg"></i>
          </button>
        </div>
        <a href={adHref(ad)} target="_blank" rel="noopener noreferrer sponsored" className="ad-pop-media" data-testid="ad-popup-link">
          <img src={ad.image_url} alt={title || t('adLabel')} />
        </a>
        {(title || ad.area || ad.advertiser) && (
          <div className="ad-pop-foot">
            <div className="min-w-0">
              {title && <div className="ad-pop-title" data-testid="ad-popup-title">{title}</div>}
              <div className="ad-pop-meta">{[ad.advertiser, ad.area].filter(Boolean).join(' · ')}</div>
            </div>
            <a href={adHref(ad)} target="_blank" rel="noopener noreferrer sponsored" className="btn btn-danger btn-sm flex-shrink-0">
              {ad.link_url ? t('adVisit') : t('adCallNow')} <i className="bi bi-arrow-right"></i>
            </a>
          </div>
        )}
        <div className="ad-pop-progress" style={{ animationDuration: `${seconds}s` }} aria-hidden="true"></div>
      </div>
    </div>
  );
};

export default AdInterstitial;

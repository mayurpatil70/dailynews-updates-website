import React, { useEffect, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useSite } from '../../context/SiteContext';
import { adHref, useAds } from '../../context/AdsContext';
import { pick } from '../../utils/format';

const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** In-page advertisement slot. Rotates banner ads every 6s; shows an "advertise here" card when empty. */
const AdBanner = ({ slot = 'default', variant = 'wide' }) => {
  const { bannerAds } = useAds();
  const { settings } = useSite();
  const { language, t } = useLanguage();
  const n = bannerAds.length;
  const [i, setI] = useState(() => (n ? hash(slot) % n : 0));

  useEffect(() => {
    if (n <= 1) return undefined;
    const id = setInterval(() => setI((x) => (x + 1) % n), 6000);
    return () => clearInterval(id);
  }, [n]);

  if (settings.adsEnabled === false) return null;
  const phone = settings.adPhone || '';

  if (!n) {
    return (
      <a href={`tel:${phone.replace(/[^+\d]/g, '')}`} className={`ad-banner ad-empty ${variant}`} data-testid={`ad-slot-${slot}`}>
        <span className="ad-tag">{t('adLabel')}</span>
        <span className="ad-empty-icon"><i className="bi bi-megaphone-fill"></i></span>
        <span className="ad-empty-text">
          <strong>{t('adYourAdHere')}</strong>
          <small>{t('adYourAdHereSub')}</small>
        </span>
        <span className="ad-empty-phone"><i className="bi bi-telephone-fill me-1"></i>{phone}</span>
      </a>
    );
  }

  const ad = bannerAds[i % n];
  const title = pick(ad, 'title', language);
  return (
    <a key={ad.id} href={adHref(ad)} target="_blank" rel="noopener noreferrer sponsored" className={`ad-banner ${variant}`} data-testid={`ad-slot-${slot}`} title={title}>
      <span className="ad-tag">{t('adLabel')}</span>
      <img src={ad.image_url} alt={title || t('adLabel')} loading="lazy" />
      {title && <span className="ad-banner-caption">{title}</span>}
      {n > 1 && (
        <span className="ad-dots" aria-hidden="true">
          {bannerAds.map((x, j) => <span key={x.id} className={j === i % n ? 'on' : ''}></span>)}
        </span>
      )}
    </a>
  );
};

export default AdBanner;

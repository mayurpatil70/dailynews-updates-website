import React, { useEffect, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useSite } from '../../context/SiteContext';
import { useAds } from '../../context/AdsContext';
import { pick } from '../../utils/format';

const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/**
 * In-page advertisement slot. Rotates banner ads every 6s; shows an "advertise here" card when empty.
 * Tapping opens the Call / WhatsApp popup (the advertiser's number, or ours for an empty slot).
 */
const AdBanner = ({ slot = 'default', variant = 'wide' }) => {
  const { bannerAds, openContact } = useAds();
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
      <button type="button" onClick={() => openContact(null)} className={`ad-banner ad-empty ${variant}`} data-testid={`ad-slot-${slot}`} aria-haspopup="dialog">
        <span className="ad-tag">{t('adLabel')}</span>
        <span className="ad-empty-icon"><i className="bi bi-megaphone-fill"></i></span>
        <span className="ad-empty-text">
          <strong>{t('adYourAdHere')}</strong>
          <small>{t('adYourAdHereSub')}</small>
        </span>
        <span className="ad-empty-phone"><i className="bi bi-telephone-fill me-1"></i>{phone}</span>
      </button>
    );
  }

  const ad = bannerAds[i % n];
  const title = pick(ad, 'title', language);
  return (
    <button key={ad.id} type="button" onClick={() => openContact(ad)} className={`ad-banner ${variant}`} data-testid={`ad-slot-${slot}`} data-ad-id={ad.id} title={title} aria-haspopup="dialog">
      <span className="ad-tag">{t('adLabel')}</span>
      <img src={ad.image_url} alt={title || t('adLabel')} loading="lazy" />
      {title && <span className="ad-banner-caption">{title}</span>}
      {n > 1 && (
        <span className="ad-dots" aria-hidden="true">
          {bannerAds.map((x, j) => <span key={x.id} className={j === i % n ? 'on' : ''}></span>)}
        </span>
      )}
    </button>
  );
};

export default AdBanner;

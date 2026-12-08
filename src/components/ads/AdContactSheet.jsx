import React, { useEffect, useRef } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useSite } from '../../context/SiteContext';
import { adHref, trackAdTap, useAds } from '../../context/AdsContext';
import { pick } from '../../utils/format';
import { telHref, waHref } from '../../utils/phone';

/**
 * Popup that opens when a reader taps an advertisement: Call / WhatsApp (and Visit website when the ad has a link).
 * For an empty "advertise here" slot it offers the newspaper's own advertising number.
 */
const AdContactSheet = () => {
  const { contact, closeContact } = useAds();
  const { settings } = useSite();
  const { language, t } = useLanguage();
  const closeRef = useRef(null);
  const open = !!contact;

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && closeContact();
    document.addEventListener('keydown', onKey);
    document.body.classList.add('ad-open');
    if (closeRef.current) closeRef.current.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('ad-open');
    };
  }, [open, closeContact]);

  if (!open) return null;
  const ad = contact.ad;
  const ourPhone = settings.adPhone || settings.contactPhone || '';
  const phone = ad ? ad.phone : ourPhone;
  const whatsapp = ad ? ad.whatsapp || ad.phone : settings.adWhatsapp || ourPhone;
  const tel = telHref(phone);
  const wa = waHref(whatsapp, ad ? t('adWaAdvertiser') : t('adWaUs'));
  const link = ad && ad.link_url && !/^tel:/i.test(ad.link_url) ? adHref(ad) : '';
  const title = ad ? pick(ad, 'title', language) || ad.advertiser || t('adContactTitle') : t('adContactUs');
  const sub = ad ? [ad.advertiser !== title && ad.advertiser, ad.area].filter(Boolean).join(' · ') : t('adContactUsSub');
  const tap = () => {
    trackAdTap(ad);
    setTimeout(closeContact, 300);
  };

  return (
    <div className="ad-sheet-backdrop" role="dialog" aria-modal="true" aria-label={t('adContactTitle')} data-testid="ad-contact-sheet" onClick={(e) => e.target === e.currentTarget && closeContact()}>
      <div className="ad-sheet">
        <div className="ad-sheet-head">
          {ad && ad.image_url && <img src={ad.image_url} alt="" className="ad-sheet-thumb" />}
          {!ad && <span className="ad-sheet-icon"><i className="bi bi-megaphone-fill"></i></span>}
          <div className="min-w-0 flex-grow-1">
            <span className="ad-sheet-kicker">{ad ? t('adSponsored') : t('adLabel')}</span>
            <div className="ad-sheet-title" data-testid="ad-sheet-title">{title}</div>
            {sub && <div className="ad-sheet-sub">{sub}</div>}
          </div>
          <button ref={closeRef} type="button" className="ad-sheet-close" onClick={closeContact} aria-label={t('adClose')} data-testid="ad-sheet-close">
            <i className="bi bi-x-lg"></i>
          </button>
        </div>
        <div className="ad-sheet-actions">
          {tel && (
            <a href={tel} className="ad-sheet-btn call" onClick={tap} data-testid="ad-sheet-call">
              <i className="bi bi-telephone-fill"></i>
              <span><strong>{t('adCall')}</strong><small>{phone}</small></span>
            </a>
          )}
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="ad-sheet-btn wa" onClick={tap} data-testid="ad-sheet-whatsapp">
              <i className="bi bi-whatsapp"></i>
              <span><strong>{t('adWhatsapp')}</strong><small>{whatsapp}</small></span>
            </a>
          )}
          {link && (
            <a href={link} target="_blank" rel="noopener noreferrer sponsored" className="ad-sheet-btn web" onClick={() => setTimeout(closeContact, 300)} data-testid="ad-sheet-visit">
              <i className="bi bi-box-arrow-up-right"></i>
              <span><strong>{t('adWebsite')}</strong></span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdContactSheet;

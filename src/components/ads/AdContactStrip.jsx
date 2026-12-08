import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useSite } from '../../context/SiteContext';
import { useAds } from '../../context/AdsContext';

/** "Advertisement | अपने क्षेत्र की खबरें तथा उचित दरों में विज्ञापन ( प्रचार ) हेतु सम्पर्क करें :- +91 93899 25581" */
const AdContactStrip = () => {
  const { language, t } = useLanguage();
  const { settings } = useSite();
  const { openContact } = useAds();
  if (settings.adsEnabled === false) return null;
  const phone = settings.adPhone || '';
  const text = language === 'hi' ? settings.adContactHi : settings.adContactEn;
  return (
    <section className="ad-contact" aria-label={t('adLabel')} data-testid="ad-contact">
      <span className="ad-contact-badge"><i className="bi bi-megaphone-fill me-1"></i>{language === 'hi' ? 'विज्ञापन' : 'Advertisement'}</span>
      <span className="ad-contact-text">{text} :-</span>
      {phone && (
        <button type="button" onClick={() => openContact(null)} className="ad-contact-phone" data-testid="ad-contact-phone" aria-haspopup="dialog">
          <i className="bi bi-telephone-fill me-1"></i>{phone}
        </button>
      )}
    </section>
  );
};

export default AdContactStrip;

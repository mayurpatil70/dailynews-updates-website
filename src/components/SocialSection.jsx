import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useSite } from '../context/SiteContext';
import { subscribeUrl } from '../utils/youtube';

/** Facebook + YouTube call-to-action cards with logos that link straight to Soar Samachar's pages. */
const SocialSection = () => {
  const { t } = useLanguage();
  const { settings } = useSite();
  return (
    <section className="social-cards row g-3" aria-label={t('connectWithUs')} data-testid="social-section">
      {settings.facebookUrl && (
        <div className="col-md-6">
          <a href={settings.facebookUrl} target="_blank" rel="noopener noreferrer" className="social-card fb" data-testid="facebook-link">
            <span className="social-card-logo"><i className="bi bi-facebook"></i></span>
            <span className="social-card-text">
              <strong>{t('facebookPage')}</strong>
              <small>{t('facebookText')}</small>
            </span>
            <span className="social-card-btn"><i className="bi bi-hand-thumbs-up-fill me-1"></i>{t('followFacebook')}</span>
          </a>
        </div>
      )}
      {settings.youtubeUrl && (
        <div className="col-md-6">
          <a href={subscribeUrl(settings.youtubeUrl)} target="_blank" rel="noopener noreferrer" className="social-card yt" data-testid="youtube-link">
            <span className="social-card-logo"><i className="bi bi-youtube"></i></span>
            <span className="social-card-text">
              <strong>{t('youtubeChannel')}</strong>
              <small>{t('youtubeText')}</small>
            </span>
            <span className="social-card-btn"><i className="bi bi-bell-fill me-1"></i>{t('subscribe')}</span>
          </a>
        </div>
      )}
    </section>
  );
};

export default SocialSection;

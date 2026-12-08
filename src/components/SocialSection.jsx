import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useSite } from '../context/SiteContext';
import { subscribeUrl } from '../utils/youtube';

/** "हमसे जुड़ें" — call-to-action cards for every social link set in Admin → Site Settings. */
const SocialSection = () => {
  const { language, t } = useLanguage();
  const { settings } = useSite();
  const hi = language === 'hi';
  const cards = [
    settings.facebookUrl && { key: 'fb', url: settings.facebookUrl, icon: 'bi-facebook', title: t('facebookPage'), text: t('facebookText'), btn: t('followFacebook'), btnIcon: 'bi-hand-thumbs-up-fill', testid: 'facebook-link' },
    settings.youtubeUrl && { key: 'yt', url: subscribeUrl(settings.youtubeUrl), icon: 'bi-youtube', title: t('youtubeChannel'), text: t('youtubeText'), btn: t('subscribe'), btnIcon: 'bi-bell-fill', testid: 'youtube-link' },
    settings.instagramUrl && { key: 'ig', url: settings.instagramUrl, icon: 'bi-instagram', title: 'Instagram', text: hi ? 'तस्वीरें और रील्स देखें' : 'Photos and reels', btn: hi ? 'फॉलो करें' : 'Follow', btnIcon: 'bi-plus-lg', testid: 'instagram-link' },
    settings.whatsappUrl && { key: 'wa', url: settings.whatsappUrl, icon: 'bi-whatsapp', title: 'WhatsApp', text: hi ? 'खबरें सीधे WhatsApp पर पाएं' : 'Get news on WhatsApp', btn: hi ? 'जुड़ें' : 'Join', btnIcon: 'bi-plus-lg', testid: 'whatsapp-link' },
    settings.twitterUrl && { key: 'x', url: settings.twitterUrl, icon: 'bi-twitter-x', title: 'X (Twitter)', text: hi ? 'ताज़ा अपडेट पाएं' : 'Live updates', btn: hi ? 'फॉलो करें' : 'Follow', btnIcon: 'bi-plus-lg', testid: 'x-link' },
  ].filter(Boolean);
  const col = cards.length >= 3 ? 'col-sm-6 col-lg-3' : 'col-md-6';
  return (
    <section className={`social-cards row g-3 ${cards.length >= 3 ? 'compact' : ''}`} aria-label={t('connectWithUs')} data-testid="social-section">
      {cards.slice(0, 4).map((c) => (
        <div className={col} key={c.key}>
          <a href={c.url} target="_blank" rel="noopener noreferrer" className={`social-card ${c.key}`} data-testid={c.testid}>
            <span className="social-card-logo"><i className={`bi ${c.icon}`}></i></span>
            <span className="social-card-text">
              <strong>{c.title}</strong>
              <small>{c.text}</small>
            </span>
            <span className="social-card-btn"><i className={`bi ${c.btnIcon} me-1`}></i>{c.btn}</span>
          </a>
        </div>
      ))}
    </section>
  );
};

export default SocialSection;

import React from 'react';
import { useSite } from '../context/SiteContext';

/** Facebook / YouTube (and optional extra) icon links, driven by admin settings. */
const SocialIcons = ({ className = '', size = '' }) => {
  const { settings } = useSite();
  const links = [
    { url: settings.facebookUrl, icon: 'bi-facebook', label: 'Facebook', cls: 'fb' },
    { url: settings.youtubeUrl, icon: 'bi-youtube', label: 'YouTube', cls: 'yt' },
    { url: settings.instagramUrl, icon: 'bi-instagram', label: 'Instagram', cls: 'ig' },
    { url: settings.twitterUrl, icon: 'bi-twitter-x', label: 'X', cls: 'x' },
    { url: settings.whatsappUrl, icon: 'bi-whatsapp', label: 'WhatsApp', cls: 'wa' },
  ].filter((l) => l.url);
  return (
    <div className={`social-icons ${className}`}>
      {links.map((l) => (
        <a key={l.label} href={l.url} target="_blank" rel="noopener noreferrer" aria-label={l.label} title={l.label} className={`social-icon ${l.cls} ${size}`}>
          <i className={`bi ${l.icon}`}></i>
        </a>
      ))}
    </div>
  );
};

export default SocialIcons;

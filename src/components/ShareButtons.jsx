import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';

const ShareButtons = ({ title, shareUrl }) => {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);
  const url = shareUrl || (typeof window !== 'undefined' ? window.location.href : '');
  const enc = encodeURIComponent;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {}
  };
  return (
    <div className="share-row" aria-label={t('share')}>
      <span className="fw-semibold me-1">{t('share')}:</span>
      <a className="share-btn wa" href={`https://wa.me/?text=${enc(`${title} ${url}`)}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><i className="bi bi-whatsapp"></i></a>
      <a className="share-btn fb" href={`https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`} target="_blank" rel="noopener noreferrer" aria-label="Facebook"><i className="bi bi-facebook"></i></a>
      <a className="share-btn x" href={`https://twitter.com/intent/tweet?text=${enc(title)}&url=${enc(url)}`} target="_blank" rel="noopener noreferrer" aria-label="X"><i className="bi bi-twitter-x"></i></a>
      <button type="button" className="share-btn copy" onClick={copy} aria-label="Copy link"><i className={`bi ${copied ? 'bi-check2' : 'bi-link-45deg'}`}></i></button>
      {copied && <small className="text-success">{t('linkCopied')}</small>}
    </div>
  );
};

export default ShareButtons;

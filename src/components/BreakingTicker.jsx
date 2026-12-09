import React, { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useSite } from '../context/SiteContext';
import { pick } from '../utils/format';
import { BreakingLink } from './Header/TopBar';

/** Homepage "Breaking News" ticker (formerly "News Buzz"). Each item links to its story. */
const BreakingTicker = () => {
  const { language, t } = useLanguage();
  const { breaking, loading } = useSite();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = breaking.length;

  useEffect(() => {
    if (n <= 1 || paused) return undefined;
    const id = setInterval(() => setIndex((i) => (i + 1) % n), 4500);
    return () => clearInterval(id);
  }, [n, paused]);

  // reserve the ticker's height on the very first visit while site data loads (avoids a layout jump)
  if (!n) return loading ? <div className="breaking-box breaking-skeleton skeleton" aria-hidden="true" /> : null;
  const item = breaking[index % n];

  return (
    <div className="breaking-box" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} data-testid="breaking-ticker">
      <div className="breaking-box-label">
        <i className="bi bi-lightning-charge-fill animate-flash"></i>
        <span>{t('breakingNews')}</span>
      </div>
      <div className="breaking-box-text" aria-live="polite">
        <BreakingLink item={item} className="breaking-box-link">{pick(item, 'text', language)}</BreakingLink>
      </div>
      {n > 1 && (
        <div className="breaking-box-ctrl">
          <button type="button" onClick={() => setIndex((i) => (i - 1 + n) % n)} aria-label="Previous"><i className="bi bi-chevron-left"></i></button>
          <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? 'Play' : 'Pause'}><i className={`bi ${paused ? 'bi-play-fill' : 'bi-pause-fill'}`}></i></button>
          <button type="button" onClick={() => setIndex((i) => (i + 1) % n)} aria-label="Next"><i className="bi bi-chevron-right"></i></button>
        </div>
      )}
    </div>
  );
};

export default BreakingTicker;

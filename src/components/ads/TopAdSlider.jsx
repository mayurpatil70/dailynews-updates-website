import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useSite } from '../../context/SiteContext';
import { adHref, useAds } from '../../context/AdsContext';
import { pick } from '../../utils/format';
import AdBanner from './AdBanner';

/**
 * Full-width advertisement slider at the top of the homepage (admin: Advertisements → "Show in top slider").
 * Shows up to N slides (default 3) and moves to the next one every few seconds (default 3).
 * Tapping a slide opens Call / WhatsApp options; "Visit" opens the advertiser's website when there is one.
 * Falls back to the normal header banner slot when no slider ads are live.
 */
const TopAdSlider = () => {
  const { sliderAds, openContact, loaded } = useAds();
  const { settings } = useSite();
  const { language, t } = useLanguage();
  const max = Math.max(1, parseInt(settings.topSliderMax, 10) || 3);
  const seconds = Math.max(2, parseInt(settings.topSliderSeconds, 10) || 3);
  const slides = sliderAds.slice(0, max);
  const n = slides.length;
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const touch = useRef(null);
  const swiped = useRef(false); // a swipe must not also count as a tap

  const go = useCallback((to) => setI(() => ((to % n) + n) % n), [n]);

  useEffect(() => {
    if (n <= 1 || paused) return undefined;
    const id = setInterval(() => setI((x) => (x + 1) % n), seconds * 1000);
    return () => clearInterval(id);
  }, [n, paused, seconds, i]);

  useEffect(() => {
    if (i >= n && n) setI(0);
  }, [i, n]);

  if (settings.adsEnabled === false) return null;
  // Keep the slider's 3:1 box while ads are still loading so the page below doesn't jump when it appears.
  if (!n && !loaded) return <div className="top-ad-slider top-ad-skeleton skeleton" aria-hidden="true" data-testid="top-ad-skeleton" />;
  if (!n) return <AdBanner slot="home-header" />;

  const onTouchStart = (e) => {
    touch.current = e.touches[0].clientX;
    swiped.current = false;
    setPaused(true);
  };
  const onTouchEnd = (e) => {
    const start = touch.current;
    touch.current = null;
    setPaused(false);
    if (start === null) return;
    const dx = e.changedTouches[0].clientX - start;
    if (Math.abs(dx) > 40) {
      swiped.current = true;
      go(i + (dx < 0 ? 1 : -1));
    }
  };

  return (
    <section
      className="top-ad-slider"
      aria-roledescription="carousel"
      aria-label={t('adLabel')}
      data-testid="top-ad-slider"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div className="top-ad-track" style={{ transform: `translateX(-${(i % n) * 100}%)` }}>
        {slides.map((ad, j) => {
          const title = pick(ad, 'title', language) || ad.advertiser || t('adLabel');
          const hasSite = ad.link_url && !/^tel:/i.test(ad.link_url);
          return (
            <div
              key={ad.id}
              className="top-ad-slide"
              role="group"
              aria-roledescription="slide"
              aria-label={`${j + 1} / ${n}: ${title}`}
              aria-hidden={j !== i % n}
              data-testid="top-ad-slide"
            >
              <button type="button" className="top-ad-media" onClick={() => !swiped.current && openContact(ad)} tabIndex={j === i % n ? 0 : -1} aria-label={`${title} – ${t('adContact')}`}>
                <img src={ad.image_url} alt={title} loading={j === 0 ? 'eager' : 'lazy'} fetchpriority={j === 0 ? 'high' : 'low'} decoding={j === 0 ? 'sync' : 'async'} width="1200" height="400" />
              </button>
              {hasSite ? (
                <a href={adHref(ad)} target="_blank" rel="noopener noreferrer sponsored" className="top-ad-visit" tabIndex={j === i % n ? 0 : -1} data-testid="top-ad-visit">
                  {t('adVisit')} <i className="bi bi-box-arrow-up-right"></i>
                </a>
              ) : (
                <button type="button" className="top-ad-visit" onClick={() => openContact(ad)} tabIndex={j === i % n ? 0 : -1} data-testid="top-ad-visit">
                  <i className="bi bi-telephone-fill"></i> {t('adContact')}
                </button>
              )}
            </div>
          );
        })}
      </div>
      <span className="top-ad-tag">{t('adSponsored')}</span>
      {n > 1 && (
        <>
          <button type="button" className="top-ad-arrow prev" onClick={() => go(i - 1)} aria-label={t('adPrev')} data-testid="top-ad-prev"><i className="bi bi-chevron-left"></i></button>
          <button type="button" className="top-ad-arrow next" onClick={() => go(i + 1)} aria-label={t('adNext')} data-testid="top-ad-next"><i className="bi bi-chevron-right"></i></button>
          <div className="top-ad-dots">
            {slides.map((ad, j) => (
              <button key={ad.id} type="button" className={j === i % n ? 'on' : ''} onClick={() => go(j)} aria-label={t('adGoTo', { n: j + 1 })} aria-current={j === i % n}><span></span></button>
            ))}
          </div>
        </>
      )}
    </section>
  );
};

export default TopAdSlider;

import { useEffect } from 'react';
import { isLowPerf, onLowPerf } from './perf';

// Lenis smooth scrolling for the public site (not the admin panel).
// Loaded lazily so it never delays the first paint, and skipped for readers who prefer reduced motion and on
// low-performance devices (utils/perf.js). Touch scrolling stays native (Lenis only smooths wheel / trackpad).
let lenis = null;

export const getLenis = () => lenis;

/** Jump to the top of the page (used on route changes). */
export function scrollToTop() {
  if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
  else if (typeof window !== 'undefined' && window.scrollTo) window.scrollTo(0, 0);
}

/** Smoothly scroll an element into view (falls back to the native smooth scroll). */
export function scrollToElement(el, offset = -90) {
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset });
  else if (el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export function useSmoothScroll(enabled = true) {
  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || process.env.NODE_ENV === 'test') return undefined;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || isLowPerf()) return undefined;

    let cancelled = false;
    let rafId = 0;
    let mo = null;
    let offLow = () => {};

    const destroy = () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (mo) mo.disconnect();
      offLow();
      if (lenis) {
        lenis.destroy();
        lenis = null;
      }
    };

    // Start once the browser is idle so it never competes with the first render.
    const start = () =>
      import('lenis')
        .then(({ default: Lenis }) => {
          if (cancelled) return;
          lenis = new Lenis({
            duration: 1.05,
            easing: (t) => Math.min(1, 1.001 - 2 ** (-10 * t)),
            smoothWheel: true,
            syncTouch: false,
            allowNestedScroll: true,
            autoResize: true,
          });
          const raf = (time) => {
            if (lenis) lenis.raf(time);
            rafId = requestAnimationFrame(raf);
          };
          rafId = requestAnimationFrame(raf);
          // Pause page scrolling while an advertisement popup / contact sheet is open.
          const sync = () => {
            if (!lenis) return;
            if (document.body.classList.contains('ad-open')) lenis.stop();
            else lenis.start();
          };
          mo = new MutationObserver(sync);
          mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
          sync();
          offLow = onLowPerf((low) => low && destroy());
        })
        .catch(() => {});

    const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 300));
    const cancelIdle = window.cancelIdleCallback || clearTimeout;
    const idleId = idle(start, { timeout: 1500 });

    return () => {
      cancelIdle(idleId);
      destroy();
    };
  }, [enabled]);
}

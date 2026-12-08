// Low-performance mode: on slow / low-FPS devices the card animations and hover effects are switched off
// (html.low-perf, see App.css) so scrolling stays smooth. Decided once per session.
const KEY = 'soar-low-perf';
const listeners = new Set();
let low = false;

const apply = () => {
  if (typeof document !== 'undefined') document.documentElement.classList.toggle('low-perf', low);
  listeners.forEach((fn) => fn(low));
};

export const isLowPerf = () => low;
export const onLowPerf = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export function markLowPerf(reason = 'fps') {
  if (low) return;
  low = true;
  try {
    sessionStorage.setItem(KEY, reason);
  } catch (e) {}
  apply();
}

/** Cheap hints available immediately (no measuring). */
export function hintsSayLow(nav = typeof navigator !== 'undefined' ? navigator : {}, win = typeof window !== 'undefined' ? window : {}) {
  const conn = nav.connection || {};
  if (conn.saveData) return 'save-data';
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2) return 'memory';
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency > 0 && nav.hardwareConcurrency <= 2) return 'cpu';
  if (win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'reduced-motion';
  return '';
}

/** Average frames per second over `samples` consecutive frames (resolves early if the tab is hidden). */
export function measureFps(samples = 45) {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === 'undefined' || typeof performance === 'undefined') return resolve(60);
    let n = 0;
    let start = 0;
    const tick = (t) => {
      if (!start) start = t;
      n += 1;
      if (document.hidden) return resolve(60);
      if (n >= samples) return resolve(((n - 1) * 1000) / Math.max(1, t - start));
      return requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

/**
 * Run once at start-up: honour the stored decision, then device hints, then measure FPS twice — once after load and
 * once during the first scroll (where jank shows). Below ~40 fps → low-perf mode.
 */
export function initPerfMode() {
  if (typeof window === 'undefined') return;
  try {
    if (sessionStorage.getItem(KEY)) {
      markLowPerf(sessionStorage.getItem(KEY));
      return;
    }
  } catch (e) {}
  const hint = hintsSayLow();
  if (hint) {
    markLowPerf(hint);
    return;
  }
  const check = async () => {
    const fps = await measureFps();
    if (fps < 40) markLowPerf('fps');
  };
  const later = window.requestIdleCallback || ((fn) => setTimeout(fn, 1200));
  if (document.readyState === 'complete') later(check);
  else window.addEventListener('load', () => later(check), { once: true });
  const onScroll = () => {
    window.removeEventListener('scroll', onScroll);
    check();
  };
  window.addEventListener('scroll', onScroll, { passive: true });
}

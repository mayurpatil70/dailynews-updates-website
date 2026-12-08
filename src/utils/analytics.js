// Anonymous page-view tracking for Admin → Analytics (no cookies, no personal data), plus optional Google Analytics 4.
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useSite } from '../context/SiteContext';

const DAY_KEY = 'soar-visit-day';

/** true the first time this browser is seen today (counts unique visitors without storing any identifier on the server). */
export function firstVisitToday(storage = typeof localStorage !== 'undefined' ? localStorage : null, today = new Date().toISOString().slice(0, 10)) {
  try {
    if (!storage) return false;
    if (storage.getItem(DAY_KEY) === today) return false;
    storage.setItem(DAY_KEY, today);
    return true;
  } catch (e) {
    return false;
  }
}

export function trackPageView(path, referrer) {
  if (typeof window === 'undefined' || /^\/admin/.test(path)) return;
  if (navigator.webdriver) return; // automated browsers
  const body = JSON.stringify({ p: path, r: referrer || '', v: firstVisitToday() ? 1 : 0 });
  try {
    if (navigator.sendBeacon) {
      navigator.sendBeacon('/api/track', new Blob([body], { type: 'application/json' }));
      return;
    }
  } catch (e) {}
  fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
}

let gaLoaded = '';
function loadGa(id) {
  if (gaLoaded === id || !/^G-[A-Z0-9]+$/.test(id)) return;
  gaLoaded = id;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() { window.dataLayer.push(arguments); }; // eslint-disable-line prefer-rest-params
  window.gtag('js', new Date());
  window.gtag('config', id, { send_page_view: false, anonymize_ip: true });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
  document.head.appendChild(s);
}

/** Sends one page view per route change on the public site. */
export function usePageTracking() {
  const { pathname } = useLocation();
  const { settings, loading } = useSite();
  const ga = settings.gaMeasurementId;
  useEffect(() => {
    if (pathname.startsWith('/admin')) return undefined;
    const first = !window.__soarTracked;
    window.__soarTracked = true;
    // first view keeps the external referrer (Google, Facebook, WhatsApp…); later SPA navigations are internal
    const id = setTimeout(() => trackPageView(pathname, first ? document.referrer : window.location.origin), 300);
    return () => clearTimeout(id);
  }, [pathname]);
  useEffect(() => {
    if (loading || !ga || pathname.startsWith('/admin')) return;
    loadGa(ga);
    window.gtag('event', 'page_view', { page_path: pathname, page_location: window.location.href, page_title: document.title });
  }, [ga, loading, pathname]);
}

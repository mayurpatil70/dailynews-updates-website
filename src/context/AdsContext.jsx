import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { fetchPublic, onContentChanged, readCache } from '../api/cache';

const AdsContext = createContext({ ads: [], loaded: true, popupAds: [], bannerAds: [], sliderAds: [], refresh: () => {}, contact: null, openContact: () => {}, closeContact: () => {} });
const ROTATION_KEY = 'soar-ad-rotation';

/**
 * Loads active advertisements once per visit; popup rotation index is kept for the browser session.
 * Also owns the "Call / WhatsApp" contact sheet that opens when a reader taps any advertisement.
 */
export const AdsProvider = ({ children }) => {
  const [ads, setAds] = useState(() => {
    const cached = readCache('/api/ads');
    return Array.isArray(cached) ? cached : [];
  });
  // true once ads are known (from the cache or the network) — the slider reserves its space until then
  const [loaded, setLoaded] = useState(() => Array.isArray(readCache('/api/ads')));
  // contact = { ad } for an advertiser, { ad: null } for "advertise with us", null when closed
  const [contact, setContact] = useState(null);
  const openContact = useCallback((ad = null) => setContact({ ad }), []);
  const closeContact = useCallback(() => setContact(null), []);
  const refresh = useCallback(() => {
    fetchPublic('/api/ads')
      .then((list) => setAds(Array.isArray(list) ? list : []))
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);
  useEffect(() => {
    refresh();
    return onContentChanged(refresh);
  }, [refresh]);

  const value = useMemo(() => {
    const popupAds = ads.filter((a) => a.placement === 'popup' || a.placement === 'both');
    const bannerAds = ads.filter((a) => a.placement === 'banner' || a.placement === 'both');
    const sliderAds = ads.filter((a) => a.top_slider);
    return { ads, loaded, popupAds, bannerAds, sliderAds, refresh, contact, openContact, closeContact };
  }, [ads, loaded, refresh, contact, openContact, closeContact]);
  return <AdsContext.Provider value={value}>{children}</AdsContext.Provider>;
};

export const useAds = () => useContext(AdsContext);

/** Returns the next popup index (1 by 1, back to the first after the last) and advances the counter. */
export function takeNextAdIndex(count) {
  if (!count) return -1;
  let n = 0;
  try {
    n = parseInt(sessionStorage.getItem(ROTATION_KEY) || '0', 10) || 0;
  } catch (e) {}
  const idx = n % count;
  try {
    sessionStorage.setItem(ROTATION_KEY, String((idx + 1) % count));
  } catch (e) {}
  return idx;
}

export const adHref = (ad) => `/api/ads/${ad.id}/go`;

/** Counts a Call / WhatsApp tap (the link itself opens the dialer or WhatsApp directly). */
export function trackAdTap(ad) {
  if (!ad || !ad.id) return;
  const url = `/api/ads/${ad.id}/click`;
  try {
    if (navigator.sendBeacon && navigator.sendBeacon(url, new Blob(['{}'], { type: 'application/json' }))) return;
  } catch (e) {}
  try {
    fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}', keepalive: true }).catch(() => {});
  } catch (e) {}
}

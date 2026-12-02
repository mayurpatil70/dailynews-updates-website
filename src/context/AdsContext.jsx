import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';

const AdsContext = createContext({ ads: [], popupAds: [], bannerAds: [], refresh: () => {} });
const ROTATION_KEY = 'soar-ad-rotation';

/** Loads active advertisements once per visit; popup rotation index is kept for the browser session. */
export const AdsProvider = ({ children }) => {
  const [ads, setAds] = useState([]);
  const refresh = useCallback(() => {
    api('/api/ads').then((list) => setAds(Array.isArray(list) ? list : [])).catch(() => setAds([]));
  }, []);
  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo(() => {
    const popupAds = ads.filter((a) => a.placement === 'popup' || a.placement === 'both');
    const bannerAds = ads.filter((a) => a.placement === 'banner' || a.placement === 'both');
    return { ads, popupAds, bannerAds, refresh };
  }, [ads, refresh]);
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

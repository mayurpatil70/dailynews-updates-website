import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { fetchPublic, onContentChanged, readCache } from '../api/cache';
import { LanguageContext } from './LanguageContext';

const SiteContext = createContext(null);

export const FALLBACK_SETTINGS = {
  siteNameEn: 'Soar Samachar',
  siteNameHi: 'सोर समाचार',
  taglineHi: 'खबर वही - जो हो सही',
  taglineEn: 'Only the News That Is True',
  logoUrl: '/logo.png',
  facebookUrl: 'https://www.facebook.com/share/1AV4tkUGCB/',
  youtubeUrl: 'https://www.youtube.com/@SoarSamachar',
  weatherDistrict: 'pithoragarh',
  showBloodDonors: true,
  showWeather: true,
  showQuote: true,
  showLatest: true,
  adsEnabled: true,
  adPopupEnabled: true,
  adPopupSeconds: '5',
  adPhone: '+91 93899 25581',
  adContactHi: 'अपने क्षेत्र की खबरें तथा उचित दरों में विज्ञापन ( प्रचार ) हेतु सम्पर्क करें',
  adContactEn: 'For news from your area and advertising (promotion) at reasonable rates, contact',
};

/** Loads site-wide data (settings, breaking news, shows, quote of the day) once per page load. */
const fromData = (data) => ({
  settings: { ...FALLBACK_SETTINGS, ...((data && data.settings) || {}) },
  breaking: (data && data.breaking) || [],
  shows: (data && data.shows) || [],
  quote: (data && data.quote) || null,
});

/**
 * Loads site-wide data (settings, breaking news, shows, quote of the day). Paints instantly from the last visit's
 * cache, reuses the request index.html already started, and reloads whenever the admin saves a change.
 */
export const SiteProvider = ({ children }) => {
  const [state, setState] = useState(() => {
    const cached = readCache('/api/bootstrap');
    return cached
      ? { ...fromData(cached), loading: false, error: null }
      : { ...fromData(null), loading: true, error: null };
  });

  const refresh = useCallback(async () => {
    try {
      const data = await fetchPublic('/api/bootstrap');
      setState({ ...fromData(data), loading: false, error: null });
    } catch (error) {
      setState((s) => ({ ...s, loading: false, error }));
    }
  }, []);

  useEffect(() => {
    refresh();
    return onContentChanged(refresh);
  }, [refresh]);

  // Apply the admin's renamed menu items / section titles everywhere t() is used.
  const lang = useContext(LanguageContext);
  const setLabelOverrides = lang && lang.setLabelOverrides;
  const labels = state.settings.labels;
  useEffect(() => {
    if (setLabelOverrides) setLabelOverrides(labels);
  }, [labels, setLabelOverrides]);

  const value = useMemo(() => ({ ...state, refresh }), [state, refresh]);
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
};

export const useSite = () => {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSite must be used within a SiteProvider');
  return ctx;
};

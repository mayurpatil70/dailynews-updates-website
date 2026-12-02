import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';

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
export const SiteProvider = ({ children }) => {
  const [state, setState] = useState({
    settings: FALLBACK_SETTINGS,
    breaking: [],
    shows: [],
    quote: null,
    loading: true,
    error: null,
  });

  const refresh = useCallback(async () => {
    try {
      const data = await api('/api/bootstrap');
      setState({
        settings: { ...FALLBACK_SETTINGS, ...(data.settings || {}) },
        breaking: data.breaking || [],
        shows: data.shows || [],
        quote: data.quote || null,
        loading: false,
        error: null,
      });
    } catch (error) {
      setState((s) => ({ ...s, loading: false, error }));
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo(() => ({ ...state, refresh }), [state, refresh]);
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
};

export const useSite = () => {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSite must be used within a SiteProvider');
  return ctx;
};

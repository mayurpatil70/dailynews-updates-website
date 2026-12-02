import React, { useCallback, useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useSite } from '../context/SiteContext';
import { DISTRICTS, districtBySlug } from '../data/constants';

// WMO weather codes → [icon, English, Hindi]
const WMO = {
  0: ['bi-sun-fill', 'Clear sky', 'साफ़ आसमान'],
  1: ['bi-cloud-sun-fill', 'Mainly clear', 'अधिकतर साफ़'],
  2: ['bi-cloud-sun-fill', 'Partly cloudy', 'आंशिक बादल'],
  3: ['bi-clouds-fill', 'Overcast', 'घने बादल'],
  45: ['bi-cloud-fog2-fill', 'Fog', 'कोहरा'],
  48: ['bi-cloud-fog2-fill', 'Freezing fog', 'जमने वाला कोहरा'],
  51: ['bi-cloud-drizzle-fill', 'Light drizzle', 'हल्की बूंदाबांदी'],
  53: ['bi-cloud-drizzle-fill', 'Drizzle', 'बूंदाबांदी'],
  55: ['bi-cloud-drizzle-fill', 'Heavy drizzle', 'तेज़ बूंदाबांदी'],
  56: ['bi-cloud-sleet-fill', 'Freezing drizzle', 'जमने वाली बूंदाबांदी'],
  57: ['bi-cloud-sleet-fill', 'Freezing drizzle', 'जमने वाली बूंदाबांदी'],
  61: ['bi-cloud-rain-fill', 'Light rain', 'हल्की बारिश'],
  63: ['bi-cloud-rain-fill', 'Rain', 'बारिश'],
  65: ['bi-cloud-rain-heavy-fill', 'Heavy rain', 'भारी बारिश'],
  66: ['bi-cloud-sleet-fill', 'Freezing rain', 'जमने वाली बारिश'],
  67: ['bi-cloud-sleet-fill', 'Freezing rain', 'जमने वाली बारिश'],
  71: ['bi-cloud-snow-fill', 'Light snow', 'हल्की बर्फबारी'],
  73: ['bi-cloud-snow-fill', 'Snow', 'बर्फबारी'],
  75: ['bi-snow', 'Heavy snow', 'भारी बर्फबारी'],
  77: ['bi-snow2', 'Snow grains', 'हिमकण'],
  80: ['bi-cloud-rain-fill', 'Rain showers', 'बौछारें'],
  81: ['bi-cloud-rain-fill', 'Rain showers', 'बौछारें'],
  82: ['bi-cloud-rain-heavy-fill', 'Violent showers', 'तेज़ बौछारें'],
  85: ['bi-cloud-snow-fill', 'Snow showers', 'बर्फ़ की बौछारें'],
  86: ['bi-cloud-snow-fill', 'Heavy snow showers', 'भारी बर्फ़ की बौछारें'],
  95: ['bi-cloud-lightning-rain-fill', 'Thunderstorm', 'आंधी-तूफ़ान'],
  96: ['bi-cloud-lightning-rain-fill', 'Thunderstorm with hail', 'ओलों के साथ तूफ़ान'],
  99: ['bi-cloud-lightning-rain-fill', 'Thunderstorm with hail', 'ओलों के साथ तूफ़ान'],
};
export const describeWeather = (code, lang) => {
  const w = WMO[code] || ['bi-cloud-fill', 'Weather', 'मौसम'];
  return { icon: w[0], label: lang === 'hi' ? w[2] : w[1] };
};

const REFRESH_MS = 15 * 60 * 1000;

export function weatherUrl(d) {
  const p = new URLSearchParams({
    latitude: d.lat, longitude: d.lon, timezone: 'Asia/Kolkata', forecast_days: '4',
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,precipitation',
    hourly: 'precipitation_probability',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset',
  });
  return `https://api.open-meteo.com/v1/forecast?${p.toString()}`;
}

/** Auto-updating weather (Open-Meteo, no API key). Default district comes from admin settings. */
const WeatherWidget = () => {
  const { language, t } = useLanguage();
  const { settings } = useSite();
  const [slug, setSlug] = useState(settings.weatherDistrict || 'pithoragarh');
  const [state, setState] = useState({ data: null, error: false, at: null });

  useEffect(() => {
    setSlug(settings.weatherDistrict || 'pithoragarh');
  }, [settings.weatherDistrict]);

  const district = districtBySlug(slug) || DISTRICTS[0];

  const load = useCallback(async () => {
    try {
      const r = await fetch(weatherUrl(district));
      if (!r.ok) throw new Error('weather');
      const data = await r.json();
      setState({ data, error: false, at: new Date() });
    } catch (e) {
      setState((s) => ({ ...s, error: !s.data }));
    }
  }, [district]);

  useEffect(() => {
    load();
    const id = setInterval(load, REFRESH_MS);
    return () => clearInterval(id);
  }, [load]);

  const { data } = state;
  const cur = data && data.current;
  let rainNow = null;
  if (data && data.hourly) {
    const nowIdx = data.hourly.time.findIndex((tm) => tm >= (cur && cur.time ? cur.time.slice(0, 13) : ''));
    rainNow = data.hourly.precipitation_probability[Math.max(0, nowIdx)];
  }
  const w = cur ? describeWeather(cur.weather_code, language) : null;
  const hm = (iso) => (iso ? new Date(iso).toLocaleTimeString(language === 'hi' ? 'hi-IN' : 'en-IN', { hour: 'numeric', minute: '2-digit' }) : '');

  return (
    <section className="widget weather" aria-label={t('weatherTitle')} data-testid="weather-widget">
      <div className="widget-head">
        <h2 className="widget-title"><i className="bi bi-cloud-sun-fill"></i>{t('weatherTitle')}</h2>
        <select className="form-select form-select-sm weather-select" value={slug} onChange={(e) => setSlug(e.target.value)} aria-label={t('district')}>
          {DISTRICTS.map((d) => (
            <option key={d.slug} value={d.slug}>{language === 'hi' ? d.hi : d.en}</option>
          ))}
        </select>
      </div>
      {state.error && <p className="text-muted small mb-0">{t('weatherError')}</p>}
      {!cur && !state.error && <div className="weather-skeleton" aria-hidden="true"></div>}
      {cur && (
        <>
          <div className="weather-now">
            <i className={`bi ${w.icon} weather-icon`}></i>
            <div>
              <div className="weather-temp">{Math.round(cur.temperature_2m)}°C</div>
              <div className="weather-cond">{w.label}</div>
            </div>
          </div>
          <div className="weather-grid">
            <div><span>{t('feelsLike')}</span><strong>{Math.round(cur.apparent_temperature)}°C</strong></div>
            <div><span>{t('humidity')}</span><strong>{cur.relative_humidity_2m}%</strong></div>
            <div><span>{t('rainChance')}</span><strong>{rainNow ?? data.daily.precipitation_probability_max[0]}%</strong></div>
            <div><span>{t('wind')}</span><strong>{Math.round(cur.wind_speed_10m)} km/h</strong></div>
            <div><span>{t('sunrise')}</span><strong>{hm(data.daily.sunrise[0])}</strong></div>
            <div><span>{t('sunset')}</span><strong>{hm(data.daily.sunset[0])}</strong></div>
          </div>
          <div className="weather-days">
            {data.daily.time.map((day, i) => {
              const dw = describeWeather(data.daily.weather_code[i], language);
              return (
                <div key={day} className="weather-day">
                  <span className="wd-name">{i === 0 ? t('today') : new Date(`${day}T00:00:00`).toLocaleDateString(language === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'short' })}</span>
                  <i className={`bi ${dw.icon}`} title={dw.label}></i>
                  <span className="wd-temp">{Math.round(data.daily.temperature_2m_max[i])}° / {Math.round(data.daily.temperature_2m_min[i])}°</span>
                  <span className="wd-rain"><i className="bi bi-droplet"></i>{data.daily.precipitation_probability_max[i]}%</span>
                </div>
              );
            })}
          </div>
          <div className="weather-foot">{t('autoUpdates')} · {t('updatedAt')} {state.at && state.at.toLocaleTimeString(language === 'hi' ? 'hi-IN' : 'en-IN', { hour: 'numeric', minute: '2-digit' })}</div>
        </>
      )}
    </section>
  );
};

export default WeatherWidget;

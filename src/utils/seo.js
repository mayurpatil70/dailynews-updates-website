import { useEffect } from 'react';

export const SITE_NAME = 'Soar Samachar';
export const DEFAULT_COVER = '/og-cover.jpg';

function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!content) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setLink(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export const absoluteUrl = (url) => (!url ? '' : /^https?:\/\//.test(url) ? url : `${window.location.origin}${url.startsWith('/') ? '' : '/'}${url}`);

/** Organization + WebSite (with sitelinks search box) structured data for the homepage. */
export const siteJsonLd = () => {
  const origin = window.location.origin;
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'NewsMediaOrganization',
      '@id': `${origin}/#organization`,
      name: SITE_NAME,
      alternateName: 'सोर समाचार',
      url: `${origin}/`,
      logo: { '@type': 'ImageObject', url: `${origin}/logo.png` },
      slogan: 'खबर वही - जो हो सही',
      address: { '@type': 'PostalAddress', addressLocality: 'Pithoragarh', addressRegion: 'Uttarakhand', addressCountry: 'IN' },
      areaServed: ['Pithoragarh', 'Uttarakhand', 'India'],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      '@id': `${origin}/#website`,
      url: `${origin}/`,
      name: SITE_NAME,
      alternateName: 'सोर समाचार',
      inLanguage: ['hi-IN', 'en-IN'],
      publisher: { '@id': `${origin}/#organization` },
      potentialAction: { '@type': 'SearchAction', target: `${origin}/search?q={search_term_string}`, 'query-input': 'required name=search_term_string' },
    },
  ];
};

/**
 * Per-page SEO: title, meta description, canonical, robots, Open Graph / Twitter cover image and optional JSON-LD.
 * Link-preview bots and AI crawlers get the same tags server-rendered (server/seo.js), because they do not run JS.
 */
export function useSeo({ title, description, image, type = 'website', jsonLd, home = false, noindex = false } = {}) {
  useEffect(() => {
    const fullTitle = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} (सोर समाचार) – खबर वही - जो हो सही`;
    document.title = fullTitle;
    const desc = String(description || '').replace(/\s+/g, ' ').trim().slice(0, 300);
    const img = absoluteUrl(image || DEFAULT_COVER);
    setMeta('name', 'description', desc);
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
    setMeta('property', 'og:title', title || fullTitle);
    setMeta('property', 'og:description', desc);
    setMeta('property', 'og:type', type);
    setMeta('property', 'og:site_name', `${SITE_NAME} (सोर समाचार)`);
    setMeta('property', 'og:locale', document.documentElement.lang === 'en' ? 'en_IN' : 'hi_IN');
    setMeta('property', 'og:url', window.location.origin + window.location.pathname);
    setMeta('property', 'og:image', img);
    setMeta('property', 'og:image:alt', title || fullTitle);
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', title || fullTitle);
    setMeta('name', 'twitter:description', desc);
    setMeta('name', 'twitter:image', img);
    setLink('canonical', window.location.origin + window.location.pathname);

    const blocks = [...(home ? siteJsonLd() : []), ...(jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [])];
    const scripts = blocks.map((obj) => {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.setAttribute('data-seo', 'page');
      script.text = JSON.stringify(obj);
      document.head.appendChild(script);
      return script;
    });
    return () => scripts.forEach((s) => s.remove());
  }, [title, description, image, type, jsonLd, home, noindex]);
}

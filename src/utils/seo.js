import { useEffect } from 'react';

function setMeta(attr, key, content) {
  if (!content) return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonical(href) {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

/** Per-page SEO: title, description, Open Graph / Twitter tags, canonical URL and optional JSON-LD. */
export function useSeo({ title, description, image, type = 'website', jsonLd } = {}) {
  useEffect(() => {
    const site = 'Soar Samachar';
    const fullTitle = title ? `${title} | ${site}` : `${site} (सोर समाचार) – खबर वही - जो हो सही`;
    document.title = fullTitle;
    const desc = (description || '').slice(0, 300);
    setMeta('name', 'description', desc);
    setMeta('property', 'og:title', fullTitle);
    setMeta('property', 'og:description', desc);
    setMeta('property', 'og:type', type);
    setMeta('property', 'og:site_name', site);
    setMeta('property', 'og:url', window.location.href);
    if (image) {
      const abs = image.startsWith('http') ? image : `${window.location.origin}${image}`;
      setMeta('property', 'og:image', abs);
      setMeta('name', 'twitter:image', abs);
    }
    setMeta('name', 'twitter:card', image ? 'summary_large_image' : 'summary');
    setMeta('name', 'twitter:title', fullTitle);
    setMeta('name', 'twitter:description', desc);
    setCanonical(window.location.origin + window.location.pathname);

    let script;
    if (jsonLd) {
      script = document.createElement('script');
      script.type = 'application/ld+json';
      script.setAttribute('data-seo', 'page');
      script.text = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }
    return () => {
      if (script) script.remove();
    };
  }, [title, description, image, type, jsonLd]);
}

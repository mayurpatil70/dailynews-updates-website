// Language-aware helpers for bilingual (hi/en) content.

/** Pick `${field}_${lang}` with fallback to the other language. */
export function pick(obj, field, lang) {
  if (!obj) return '';
  const other = lang === 'hi' ? 'en' : 'hi';
  return obj[`${field}_${lang}`] || obj[`${field}_${other}`] || '';
}

export function formatDate(value, lang, opts = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!value) return '';
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', opts);
}

export function timeAgo(value, lang) {
  const d = new Date(value);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (Number.isNaN(diff)) return '';
  if (diff < 60) return lang === 'hi' ? 'अभी' : 'just now';
  const units = [
    [86400 * 7, null],
    [86400, lang === 'hi' ? 'दिन पहले' : 'd ago'],
    [3600, lang === 'hi' ? 'घंटे पहले' : 'h ago'],
    [60, lang === 'hi' ? 'मिनट पहले' : 'm ago'],
  ];
  for (const [secs, label] of units) {
    if (diff >= secs) {
      if (!label) return formatDate(value, lang);
      const n = Math.floor(diff / secs);
      return lang === 'hi' ? `${n} ${label}` : `${n}${label}`;
    }
  }
  return formatDate(value, lang);
}

export const paragraphs = (text) =>
  String(text || '')
    .split(/\n\s*\n|\r\n\s*\r\n/)
    .map((p) => p.trim())
    .filter(Boolean);

export const DESK_AUTHOR = { hi: 'सोर समाचार डेस्क', en: 'Soar Samachar Desk' };
/** Byline in the current language — defaults to "सोर समाचार डेस्क" / "Soar Samachar Desk". */
export const authorName = (article, lang) => pick(article, 'author', lang) || DESK_AUTHOR[lang === 'hi' ? 'hi' : 'en'];

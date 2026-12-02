import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { categoryBySlug, districtBySlug } from '../data/constants';
import { formatDate, pick, timeAgo } from '../utils/format';
import SafeImage from './common/SafeImage';

/** Stories published in the last 12 hours get an attention-grabbing NEW badge. */
export const isNew = (article) => article && article.published_at && Date.now() - new Date(article.published_at).getTime() < 12 * 3600 * 1000;

export function articleLabel(article, lang) {
  if (article.district && article.district !== 'pithoragarh') {
    const d = districtBySlug(article.district);
    if (d) return lang === 'hi' ? d.hi : d.en;
  }
  const c = categoryBySlug(article.category);
  return c ? (lang === 'hi' ? c.hi : c.en) : article.category;
}

/**
 * variant: "card" (image on top), "list" (image left, compact), "mini" (text only).
 * Headlines are never drawn on top of images.
 */
const NewsCard = ({ article, variant = 'card', showSummary = true }) => {
  const { language, t } = useLanguage();
  if (!article) return null;
  const title = pick(article, 'title', language);
  const summary = pick(article, 'summary', language);
  const href = `/news/${article.slug}`;
  const label = articleLabel(article, language);

  if (variant === 'mini') {
    return (
      <article className="news-mini">
        <span className="news-label">{label}</span>
        <Link to={href} className="news-mini-title">{title}</Link>
        <span className="news-meta"><i className="bi bi-clock me-1"></i>{timeAgo(article.published_at, language)}</span>
      </article>
    );
  }

  if (variant === 'list') {
    return (
      <article className="news-list">
        <Link to={href} className="news-list-img" tabIndex={-1} aria-hidden="true">
          <SafeImage src={article.image_url} alt="" />
        </Link>
        <div className="news-list-body">
          <span className="news-label">{label}</span>
          <Link to={href} className="news-list-title">{title}</Link>
          <span className="news-meta"><i className="bi bi-clock me-1"></i>{formatDate(article.published_at, language)}</span>
        </div>
      </article>
    );
  }

  return (
    <article className="news-card">
      <Link to={href} className="news-card-img" tabIndex={-1} aria-hidden="true">
        <SafeImage src={article.image_url} alt="" />
        {isNew(article) && <span className="new-badge">{t('newBadge')}</span>}
      </Link>
      <div className="news-card-body">
        <span className="news-label">{label}</span>
        <h3 className="news-card-title"><Link to={href}>{title}</Link></h3>
        {showSummary && summary && <p className="news-card-summary">{summary}</p>}
        <div className="news-meta mt-auto">
          <span><i className="bi bi-clock me-1"></i>{formatDate(article.published_at, language)}</span>
        </div>
      </div>
    </article>
  );
};

export default NewsCard;

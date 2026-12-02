import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { authorName, formatDate, pick } from '../utils/format';
import SafeImage from './common/SafeImage';
import NewsCard, { articleLabel } from './NewsCard';

/**
 * Lead story + side stories. The headline sits BELOW the image (never overlaid on the photo),
 * so pictures stay clean and text is always readable.
 */
const HeroFeatured = ({ stories = [] }) => {
  const { language, t } = useLanguage();
  if (!stories.length) return null;
  const [main, ...rest] = stories;
  const title = pick(main, 'title', language);
  const summary = pick(main, 'summary', language);
  return (
    <section className="hero row g-3" aria-label={t('topStories')}>
      <div className="col-lg-7">
        <article className="hero-main" data-testid="hero-main">
          <Link to={`/news/${main.slug}`} className="hero-main-img" tabIndex={-1} aria-hidden="true">
            <SafeImage src={main.image_url} alt="" eager />
          </Link>
          <div className="hero-main-body">
            <span className="news-label">{articleLabel(main, language)}</span>
            <h2 className="hero-main-title"><Link to={`/news/${main.slug}`}>{title}</Link></h2>
            {summary && <p className="hero-main-summary">{summary}</p>}
            <div className="news-meta">
              <span><i className="bi bi-person me-1"></i>{authorName(main, language)}</span>
              <span><i className="bi bi-clock me-1"></i>{formatDate(main.published_at, language)}</span>
            </div>
          </div>
        </article>
      </div>
      <div className="col-lg-5">
        <div className="hero-side">
          {rest.slice(0, 4).map((a) => (
            <NewsCard key={a.id} article={a} variant="list" />
          ))}
        </div>
      </div>
    </section>
  );
};

export default HeroFeatured;

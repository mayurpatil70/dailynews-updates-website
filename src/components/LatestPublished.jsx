import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { formatDate, pick, timeAgo } from '../utils/format';
import SafeImage from './common/SafeImage';
import { articleLabel, isNew } from './NewsCard';

/** "ताज़ा प्रकाशित" — latest stories grid (badge on photo, time-ago · date, headline, summary, "पढ़ें →"). */
const LatestPublished = ({ items = [] }) => {
  const { language, t } = useLanguage();
  if (!items.length) return null;
  return (
    <section className="latest-section" aria-label={t('latestPublished')} data-testid="latest-published">
      <div className="latest-head">
        <div>
          <div className="latest-kicker"><i className="bi bi-lightning-charge"></i> {t('latestKicker')}</div>
          <h2 className="latest-title">{t('latestPublished')}</h2>
        </div>
        <Link to="/search" className="section-head-link">{t('viewAll')} <i className="bi bi-arrow-right"></i></Link>
      </div>
      <div className="row g-4">
        {items.slice(0, 6).map((a) => {
          const href = `/news/${a.slug}`;
          return (
            <div className="col-md-6 col-lg-4" key={a.id}>
              <article className="latest-card">
                <Link to={href} className="latest-img" tabIndex={-1} aria-hidden="true">
                  <SafeImage src={a.image_url} alt="" />
                  <span className="latest-badge">{articleLabel(a, language)}</span>
                  {isNew(a) && <span className="new-badge">{t('newBadge')}</span>}
                </Link>
                <div className="latest-body">
                  <div className="news-meta"><span><i className="bi bi-clock me-1"></i>{timeAgo(a.published_at, language)}</span><span>· {formatDate(a.published_at, language, { day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })}</span></div>
                  <h3 className="latest-card-title"><Link to={href}>{pick(a, 'title', language)}</Link></h3>
                  {pick(a, 'summary', language) && <p className="latest-summary">{pick(a, 'summary', language)}</p>}
                  <Link to={href} className="latest-read">{t('read')} <i className="bi bi-arrow-right"></i></Link>
                </div>
              </article>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default LatestPublished;

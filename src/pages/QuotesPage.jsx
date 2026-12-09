import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useSite } from '../context/SiteContext';
import { useApi } from '../hooks/useApi';
import { useSeo } from '../utils/seo';
import { pick } from '../utils/format';
import QuoteWidget from '../components/QuoteWidget';
import SectionHeader from '../components/SectionHeader';
import AdBanner from '../components/ads/AdBanner';
import { SkeletonCards } from '../components/common/States';

/** /aaj-ka-vichar — today's thought + archive of previous thoughts. */
const QuotesPage = () => {
  const { language, t } = useLanguage();
  const { quote } = useSite();
  const { data, loading } = useApi('/api/quotes');
  useSeo({ title: t('quoteTitle'), description: t('quoteSub') });
  const others = (data || []).filter((q) => !quote || q.id !== quote.id);
  return (
    <div className="container-xl py-4">
      <nav aria-label="breadcrumb">
        <ol className="breadcrumb small">
          <li className="breadcrumb-item"><Link to="/">{t('nav_home')}</Link></li>
          <li className="breadcrumb-item active" aria-current="page">{t('quoteTitle')}</li>
        </ol>
      </nav>
      <p className="text-muted mb-3">{t('quoteSub')}</p>
      <QuoteWidget showLink={false} as="h1" />
      <div className="my-4"><AdBanner slot="quotes" /></div>
      <SectionHeader title={t('previousQuotes')} icon="bi-journal-richtext" />
      {loading && <SkeletonCards count={6} />}
      <div className="row g-3" data-testid="quotes-archive">
        {others.map((q) => (
          <div className="col-md-6 col-lg-4" key={q.id}>
            <figure className="quote-card">
              <blockquote>“{pick(q, 'text', language)}”</blockquote>
              {pick(q, 'author', language) && <figcaption>— {pick(q, 'author', language)}</figcaption>}
            </figure>
          </div>
        ))}
      </div>
    </div>
  );
};

export default QuotesPage;

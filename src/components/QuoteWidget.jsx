import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useSite } from '../context/SiteContext';
import { formatDate, pick } from '../utils/format';

/** "आज का विचार" — standalone, eye-catching section (homepage + its own page). */
export const QuoteHero = ({ quote, showLink = true, as: Tag = 'h2' }) => {
  const { language, t } = useLanguage();
  if (!quote) return null;
  const text = pick(quote, 'text', language);
  const author = pick(quote, 'author', language);
  const share = `https://wa.me/?text=${encodeURIComponent(`“${text}” — ${author}\n${window.location.origin}/aaj-ka-vichar`)}`;
  return (
    <section className="quote-hero" aria-label={t('quoteTitle')} data-testid="quote-widget">
      <span className="quote-hero-glyph" aria-hidden="true">“</span>
      <span className="quote-hero-spark s1" aria-hidden="true"></span>
      <span className="quote-hero-spark s2" aria-hidden="true"></span>
      <span className="quote-hero-spark s3" aria-hidden="true"></span>
      <div className="quote-hero-head">
        <span className="quote-hero-icon"><i className="bi bi-chat-quote-fill"></i></span>
        <div>
          <Tag className="quote-hero-title">{t('quoteTitle')}</Tag>
          <div className="quote-hero-date"><i className="bi bi-calendar-heart me-1"></i>{formatDate(new Date().toISOString(), language, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div>
        </div>
      </div>
      <blockquote className="quote-hero-text">{text}</blockquote>
      {author && <div className="quote-hero-author"><span className="quote-hero-line" aria-hidden="true"></span>{author}</div>}
      <div className="quote-hero-actions">
        <a href={share} target="_blank" rel="noopener noreferrer" className="btn btn-light btn-sm fw-semibold"><i className="bi bi-whatsapp me-1 text-success"></i>{t('shareQuote')}</a>
        {showLink && <Link to="/aaj-ka-vichar" className="btn btn-outline-light btn-sm fw-semibold">{t('allQuotes')} <i className="bi bi-arrow-right"></i></Link>}
      </div>
    </section>
  );
};

/** Uses today's quote from site data. */
const QuoteWidget = (props) => {
  const { quote } = useSite();
  return <QuoteHero quote={quote} {...props} />;
};

export default QuoteWidget;

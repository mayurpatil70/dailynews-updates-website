import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useSite } from '../context/SiteContext';
import { pick } from '../utils/format';

const QuoteWidget = () => {
  const { language, t } = useLanguage();
  const { quote } = useSite();
  if (!quote) return null;
  const author = pick(quote, 'author', language);
  return (
    <section className="widget quote-widget" aria-label={t('quoteTitle')} data-testid="quote-widget">
      <h2 className="widget-title"><i className="bi bi-chat-quote-fill"></i>{t('quoteTitle')}</h2>
      <blockquote className="quote-text">“{pick(quote, 'text', language)}”</blockquote>
      {author && <div className="quote-author">— {author}</div>}
    </section>
  );
};

export default QuoteWidget;

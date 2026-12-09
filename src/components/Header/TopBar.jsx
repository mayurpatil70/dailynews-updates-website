import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useSite } from '../../context/SiteContext';
import { pick } from '../../utils/format';
import SocialIcons from '../SocialIcons';

export const breakingHref = (item) => {
  if (item.article_slug) return { internal: true, to: `/news/${item.article_slug}` };
  if (item.link_url) return { internal: item.link_url.startsWith('/'), to: item.link_url };
  return null;
};

export const BreakingLink = ({ item, className, children, tabIndex }) => {
  const href = breakingHref(item);
  if (!href) return <span className={className}>{children}</span>;
  if (href.internal) return <Link to={href.to} className={className} tabIndex={tabIndex}>{children}</Link>;
  return <a href={href.to} target="_blank" rel="noopener noreferrer" className={className} tabIndex={tabIndex}>{children}</a>;
};

/** Dark strip at the very top: date, scrolling Breaking News, social links and search. */
const TopBar = () => {
  const { language, t } = useLanguage();
  const { breaking } = useSite();
  const [term, setTerm] = useState('');
  const navigate = useNavigate();

  const items = useMemo(() => {
    if (!breaking.length) return [];
    let list = [...breaking];
    while (list.length < 6) list = [...list, ...breaking];
    return list;
  }, [breaking]);

  const today = new Date().toLocaleDateString(language === 'hi' ? 'hi-IN' : 'en-IN', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  });

  const onSearch = (e) => {
    e.preventDefault();
    if (term.trim()) {
      navigate(`/search?q=${encodeURIComponent(term.trim())}`);
      setTerm('');
    }
  };

  return (
    <div className="topbar" data-testid="topbar">
      <div className="container-xl d-flex align-items-center gap-2 py-1">
        <span className="topbar-date d-none d-lg-inline">
          <i className="bi bi-calendar3 me-1"></i>{today}
        </span>

        {items.length > 0 && (
          <div className="topbar-ticker flex-grow-1" aria-label={t('breakingNews')}>
            <span className="topbar-ticker-label">
              <i className="bi bi-lightning-charge-fill animate-flash"></i>
              <span>{t('breakingNews')}</span>
            </span>
            <div className="topbar-ticker-marquee">
              <div className="topbar-ticker-track">
                {[0, 1].map((copy) =>
                  items.map((item, idx) => (
                    <span key={`${copy}-${item.id}-${idx}`} className="topbar-ticker-item" aria-hidden={copy === 1}>
                      <BreakingLink item={item} className="topbar-ticker-link" tabIndex={copy === 1 ? -1 : undefined}>{pick(item, 'text', language)}</BreakingLink>
                      <span className="topbar-ticker-dot">•</span>
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        <div className="d-none d-md-flex align-items-center gap-2 ms-auto flex-shrink-0">
          <Link to="/blood-donors" className="topbar-blood-link">
            <i className="bi bi-droplet-fill"></i> {t('nav_bloodDonors')}
          </Link>
          <SocialIcons className="topbar-social" />
          <form onSubmit={onSearch} className="topbar-search" role="search">
            <input
              type="search"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder={t('searchPlaceholder')}
              aria-label={t('searchPlaceholder')}
            />
            <button type="submit" aria-label={t('search')}><i className="bi bi-search"></i></button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default TopBar;

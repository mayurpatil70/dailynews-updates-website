import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api, toQuery } from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import { categoryBySlug, districtBySlug, TOURISM, UTTARAKHAND_DISTRICTS } from '../data/constants';
import { useSeo } from '../utils/seo';
import { formatDate } from '../utils/format';
import NewsCard from '../components/NewsCard';
import AdBanner from '../components/ads/AdBanner';
import SectionHeader from '../components/SectionHeader';
import { EmptyState, ErrorState, NotFound, SkeletonCards } from '../components/common/States';

const PAGE = 12;

/**
 * mode: "category" (/category/:slug), "uttarakhand", "district" (/uttarakhand/:district),
 *       "pithoragarh", "search" (/search?q=&date=)
 */
const ListingPage = ({ mode }) => {
  const { slug, district: districtParam } = useParams();
  const [sp] = useSearchParams();
  const { language, t } = useLanguage();
  const hi = language === 'hi';
  const q = sp.get('q') || '';
  const date = sp.get('date') || '';

  let filter = {};
  let title = '';
  let icon = 'bi-newspaper';
  let valid = true;
  let crumbs = [];

  if (mode === 'category') {
    const c = categoryBySlug(slug);
    valid = !!c && ['national', 'aapki-kalam', 'explainer', 'health', 'sanskriti', 'mandir', 'paryatan-sthal'].includes(slug);
    if (c) {
      filter = { category: slug };
      title = hi ? c.hi : c.en;
      icon = c.icon;
      if (TOURISM.includes(slug)) crumbs = [{ to: '/paryatan', label: t('nav_paryatan') }];
    }
  } else if (mode === 'paryatan') {
    filter = { category: 'paryatan' };
    title = t('paryatanNews');
    icon = 'bi-signpost-split-fill';
  } else if (mode === 'uttarakhand') {
    filter = { category: 'uttarakhand' };
    title = t('uttarakhandNews');
    icon = 'bi-geo-alt-fill';
  } else if (mode === 'district') {
    const d = districtBySlug(districtParam);
    valid = !!d && d.slug !== 'pithoragarh';
    if (d) {
      filter = { category: 'uttarakhand', district: d.slug };
      title = t('districtNews', { district: hi ? d.hi : d.en });
      icon = 'bi-geo-alt-fill';
      crumbs = [{ to: '/uttarakhand', label: t('nav_uttarakhand') }];
    }
  } else if (mode === 'pithoragarh') {
    filter = { category: 'pithoragarh' };
    title = t('pithoragarhNews');
    icon = 'bi-pin-map-fill';
  } else if (mode === 'search') {
    filter = { q, date };
    title = date ? `${t('newsForDate')}: ${formatDate(date, language)}` : q ? `${t('searchResults')}: “${q}”` : t('allNews');
    icon = 'bi-search';
  }

  const key = JSON.stringify(filter);
  const [state, setState] = useState({ items: [], total: 0, loading: true, error: null });

  const load = async (offset = 0) => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const r = await api(`/api/articles${toQuery({ ...filter, limit: PAGE, offset })}`);
      setState((s) => ({ items: offset ? [...s.items, ...r.items] : r.items, total: r.total, loading: false, error: null }));
    } catch (error) {
      setState((s) => ({ ...s, loading: false, error }));
    }
  };

  useEffect(() => {
    if (valid) load(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, valid]);

  useSeo({
    title,
    description: hi
      ? `${title} – सोर समाचार पर ${title} से जुड़ी ताज़ा, प्रामाणिक खबरें और अपडेट। पिथौरागढ़, उत्तराखंड और देश की खबरें।`
      : `${title} – the latest, verified news and updates on Soar Samachar from Pithoragarh, Uttarakhand and India.`,
    noindex: mode === 'search',
  });

  if (!valid) return <NotFound />;

  return (
    <div className="container-xl py-4">
      <nav aria-label="breadcrumb">
        <ol className="breadcrumb small">
          <li className="breadcrumb-item"><Link to="/">{t('nav_home')}</Link></li>
          {crumbs.map((c) => <li key={c.to} className="breadcrumb-item"><Link to={c.to}>{c.label}</Link></li>)}
          <li className="breadcrumb-item active" aria-current="page">{title}</li>
        </ol>
      </nav>

      <SectionHeader
        title={title}
        icon={icon}
        as="h1"
        extra={<span className="badge text-bg-secondary">{state.total} {t('stories')}</span>}
      />

      <div className="mb-4"><AdBanner slot={`list-${mode}`} /></div>

      {(mode === 'uttarakhand' || mode === 'district') && (
        <div className="mb-4">
          <h2 className="sub-head">{t('browseDistricts')}</h2>
          <div className="district-grid">
            {UTTARAKHAND_DISTRICTS.map((d) => (
              <Link key={d.slug} to={`/uttarakhand/${d.slug}`} className={`district-tile ${d.slug === districtParam ? 'active' : ''}`}>
                <i className="bi bi-geo-alt"></i>{hi ? d.hi : d.en}
              </Link>
            ))}
          </div>
        </div>
      )}

      {(mode === 'paryatan' || (mode === 'category' && TOURISM.includes(slug))) && (
        <div className="district-chips mb-4" data-testid="tourism-chips">
          <Link to="/paryatan" className={`district-chip ${mode === 'paryatan' ? 'active' : ''}`}>{t('allParyatan')}</Link>
          {TOURISM.map((c) => {
            const cat = categoryBySlug(c);
            return <Link key={c} to={cat.path} className={`district-chip ${slug === c ? 'active' : ''}`}><i className={`bi ${cat.icon} me-1`}></i>{hi ? cat.hi : cat.en}</Link>;
          })}
        </div>
      )}

      {mode === 'search' && (q || date) && (
        <Link to="/search" className="btn btn-sm btn-outline-danger mb-3"><i className="bi bi-x-circle me-1"></i>{t('clearFilter')}</Link>
      )}

      {state.error && <ErrorState onRetry={() => load(0)} />}
      {!state.error && state.items.length === 0 && !state.loading && <EmptyState />}
      <div className="row g-4">
        {state.items.map((a) => (
          <div key={a.id} className="col-sm-6 col-lg-4"><NewsCard article={a} /></div>
        ))}
      </div>
      {state.loading && <div className={state.items.length ? 'mt-4' : ''}><SkeletonCards count={state.items.length ? 3 : 6} cols="col-sm-6 col-lg-4" /></div>}
      {!state.loading && state.items.length < state.total && (
        <div className="text-center mt-4">
          <button type="button" className="btn btn-outline-danger px-4" onClick={() => load(state.items.length)}>{t('loadMore')}</button>
        </div>
      )}
    </div>
  );
};

export default ListingPage;

import React, { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useApi } from '../hooks/useApi';
import { absoluteUrl, DEFAULT_COVER, useSeo } from '../utils/seo';
import { authorName, formatDate, pick } from '../utils/format';
import { parseBlocks } from '../utils/content';
import { categoryBySlug, districtBySlug } from '../data/constants';
import NewsCard, { articleLabel } from '../components/NewsCard';
import SafeImage from '../components/common/SafeImage';
import SectionHeader from '../components/SectionHeader';
import ShareButtons from '../components/ShareButtons';
import WeatherWidget from '../components/WeatherWidget';
import AdBanner from '../components/ads/AdBanner';
import { ErrorState, NotFound, PageSkeleton } from '../components/common/States';

const NewsDetailPage = () => {
  const { slug } = useParams();
  const { language, t } = useLanguage();
  const { data, loading, error, reload } = useApi(`/api/articles/${encodeURIComponent(slug)}`);
  const article = data && data.article;

  const title = article ? pick(article, 'title', language) : '';
  const summary = article ? pick(article, 'summary', language) : '';
  const jsonLd = useMemo(() => {
    if (!article) return null;
    const origin = window.location.origin;
    const url = `${origin}/news/${encodeURIComponent(article.slug)}`;
    const c = categoryBySlug(article.category);
    const crumbs = [{ name: 'सोर समाचार', item: `${origin}/` }];
    if (c) crumbs.push({ name: c.hi, item: origin + c.path });
    crumbs.push({ name: article.title_hi || article.title_en, item: url });
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'NewsArticle',
        headline: (article.title_hi || article.title_en || '').slice(0, 110),
        alternativeHeadline: article.title_hi && article.title_en ? article.title_en.slice(0, 110) : undefined,
        description: article.seo_description || article.summary_hi || article.summary_en,
        image: [absoluteUrl(article.image_url || DEFAULT_COVER)],
        datePublished: article.published_at,
        dateModified: article.updated_at,
        inLanguage: article.title_hi ? 'hi-IN' : 'en-IN',
        articleSection: c ? c.en : undefined,
        keywords: Array.isArray(article.tags) ? article.tags.join(', ') : undefined,
        author: { '@type': 'Person', name: article.author_hi || article.author_en || 'सोर समाचार डेस्क' },
        publisher: { '@type': 'NewsMediaOrganization', name: 'Soar Samachar', logo: { '@type': 'ImageObject', url: `${origin}/logo.png` } },
        mainEntityOfPage: { '@type': 'WebPage', '@id': url },
        speakable: { '@type': 'SpeakableSpecification', cssSelector: ['.article-title', '.article-summary'] },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.name, item: x.item })),
      },
    ];
  }, [article]);
  useSeo({
    title: article ? article.seo_title || title : '',
    description: article ? article.seo_description || summary : '',
    image: article && article.image_url,
    type: 'article',
    jsonLd,
  });

  if (loading) return <div className="container-xl py-4"><PageSkeleton count={3} /></div>;
  if (error && error.status === 404) return <NotFound />;
  if (error) return <div className="container-xl py-5"><ErrorState onRetry={reload} /></div>;
  if (!article) return null;

  const body = parseBlocks(pick(article, 'content', language));
  const cat = categoryBySlug(article.category);
  const dist = districtBySlug(article.district);
  const crumbs = [];
  if (cat) crumbs.push({ to: cat.path, label: language === 'hi' ? cat.hi : cat.en });
  if (dist && article.category === 'uttarakhand') crumbs.push({ to: `/uttarakhand/${dist.slug}`, label: language === 'hi' ? dist.hi : dist.en });

  return (
    <div className="container-xl py-4">
      <div className="row g-4">
        <article className="col-lg-8 article">
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb small">
              <li className="breadcrumb-item"><Link to="/">{t('nav_home')}</Link></li>
              {crumbs.map((c) => <li key={c.to} className="breadcrumb-item"><Link to={c.to}>{c.label}</Link></li>)}
            </ol>
          </nav>
          <span className="news-label">{articleLabel(article, language)}</span>
          <h1 className="article-title">{title}</h1>
          {summary && <p className="article-summary">{summary}</p>}
          <div className="article-meta">
            <span><i className="bi bi-person-circle me-1"></i>{authorName(article, language)}</span>
            <span><i className="bi bi-calendar3 me-1"></i>{t('published')}: {formatDate(article.published_at, language, { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>
            <span><i className="bi bi-eye me-1"></i>{article.views} {t('views')}</span>
          </div>
          {article.image_url && (
            <figure className="article-figure">
              <SafeImage src={article.image_url} alt={title} eager />
            </figure>
          )}
          <div className="article-body">
            {body.map((b, i) => {
              if (b.type === 'image') {
                return (
                  <figure key={i} className="article-inline-figure" data-testid="article-inline-photo">
                    <SafeImage src={b.src} alt={b.caption || title} />
                    {b.caption && <figcaption>{b.caption}</figcaption>}
                  </figure>
                );
              }
              if (b.type === 'youtube') {
                return (
                  <figure key={i} className="article-video" data-testid="article-inline-video">
                    <div className="ratio ratio-16x9">
                      <iframe
                        src={`https://www.youtube-nocookie.com/embed/${b.id}`}
                        title={b.caption || `${t('articleVideo')}: ${title}`}
                        loading="lazy"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                      ></iframe>
                    </div>
                    {b.caption && <figcaption>{b.caption}</figcaption>}
                  </figure>
                );
              }
              if (b.type === 'invalid') return null;
              return <p key={i}>{b.text}</p>;
            })}
          </div>
          {Array.isArray(article.tags) && article.tags.length > 0 && (
            <div className="article-tags">
              {article.tags.map((tg) => <Link key={tg} to={`/search?q=${encodeURIComponent(tg)}`} className="tag">#{tg}</Link>)}
            </div>
          )}
          <ShareButtons title={title} shareUrl={`${window.location.origin}/api/share/${encodeURIComponent(article.slug)}`} />
          <div className="my-4"><AdBanner slot="article-bottom" /></div>

          {data.related.length > 0 && (
            <section className="mt-5">
              <SectionHeader title={t('relatedNews')} icon="bi-collection" />
              <div className="row g-3">
                {data.related.map((a) => <div key={a.id} className="col-sm-6"><NewsCard article={a} showSummary={false} /></div>)}
              </div>
            </section>
          )}
        </article>
        <aside className="col-lg-4">
          <div className="sidebar-sticky d-flex flex-column gap-3">
            <AdBanner slot="article-side" variant="tall" />
            <WeatherWidget />
          </div>
        </aside>
      </div>
    </div>
  );
};

export default NewsDetailPage;

import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useApi } from '../hooks/useApi';
import { useSeo } from '../utils/seo';
import { formatDate, paragraphs, pick } from '../utils/format';
import { SHOW_META } from '../data/constants';
import { youtubeEmbed, youtubeWatch } from '../utils/youtube';
import EpisodeCard from '../components/EpisodeCard';
import ShowCard from '../components/ShowCard';
import SectionHeader from '../components/SectionHeader';
import ShareButtons from '../components/ShareButtons';
import SafeImage from '../components/common/SafeImage';
import { EmptyState, ErrorState, NotFound, SkeletonCards, PageSkeleton } from '../components/common/States';

const Crumbs = ({ items }) => {
  const { t } = useLanguage();
  return (
    <nav aria-label="breadcrumb">
      <ol className="breadcrumb small">
        <li className="breadcrumb-item"><Link to="/">{t('nav_home')}</Link></li>
        {items.map((c, i) =>
          c.to ? <li key={i} className="breadcrumb-item"><Link to={c.to}>{c.label}</Link></li> : <li key={i} className="breadcrumb-item active" aria-current="page">{c.label}</li>
        )}
      </ol>
    </nav>
  );
};

/** /soar-special — all four shows with their latest episodes. */
export const SoarSpecialPage = () => {
  const { language, t } = useLanguage();
  const { data, loading, error, reload } = useApi('/api/shows');
  useSeo({ title: t('soarSpecialTitle'), description: t('soarSpecialSub') });
  return (
    <div className="container-xl py-4">
      <Crumbs items={[{ label: t('soarSpecialTitle') }]} />
      <SectionHeader title={t('soarSpecialTitle')} icon="bi-camera-reels-fill" as="h1" />
      <p className="text-muted">{t('soarSpecialSub')}</p>
      {loading && <SkeletonCards count={4} cols="col-6 col-md-3" />}
      {error && <ErrorState onRetry={reload} />}
      {data && (
        <>
          <div className="row g-3 mb-4">
            {data.map((s) => <div key={s.slug} className="col-6 col-lg-3"><ShowCard show={s} count={s.episode_count} /></div>)}
          </div>
          {data.map((s) => (
            <section key={s.slug} className="home-section">
              <SectionHeader title={pick(s, 'name', language)} icon={SHOW_META[s.slug]?.icon} to={`/soar-special/${s.slug}`} />
              {s.episodes.length ? (
                <div className="row g-3">
                  {s.episodes.map((e) => <div key={e.id} className="col-md-6 col-lg-3"><EpisodeCard episode={e} /></div>)}
                </div>
              ) : (
                <EmptyState text={t('noEpisodes')} icon="bi-camera-reels" />
              )}
            </section>
          ))}
        </>
      )}
    </div>
  );
};

/** /soar-special/:show — one programme, all episodes (newest first). */
export const ShowPage = () => {
  const { show: slug } = useParams();
  const { language, t } = useLanguage();
  const { data, loading, error, reload } = useApi(`/api/shows/${slug}`);
  const show = data && data.show;
  useSeo({ title: show ? pick(show, 'name', language) : t('soarSpecialTitle'), description: show ? pick(show, 'description', language) : '', image: show && show.image_url });
  if (loading) return <div className="container-xl py-4"><PageSkeleton count={4} /></div>;
  if (error && error.status === 404) return <NotFound />;
  if (error) return <div className="container-xl py-5"><ErrorState onRetry={reload} /></div>;
  const meta = SHOW_META[slug] || {};
  return (
    <div className="container-xl py-4">
      <Crumbs items={[{ to: '/soar-special', label: t('soarSpecialTitle') }, { label: pick(show, 'name', language) }]} />
      <header className="show-hero" style={{ '--show-color': meta.color || '#c8232c' }}>
        <SafeImage src={show.image_url} alt="" className="show-hero-img" />
        <div className="show-hero-body">
          <span className="show-card-icon lg"><i className={`bi ${meta.icon || 'bi-camera-reels'}`}></i></span>
          <div>
            <h1 className="show-hero-title">{pick(show, 'name', language)}</h1>
            <p className="show-hero-tag">{pick(show, 'tagline', language)}</p>
            <p className="show-hero-desc">{pick(show, 'description', language)}</p>
            {show.youtube_playlist_url && (
              <a href={show.youtube_playlist_url} target="_blank" rel="noopener noreferrer" className="btn btn-danger btn-sm"><i className="bi bi-youtube me-1"></i>{t('watchOnYoutube')}</a>
            )}
          </div>
        </div>
      </header>
      <SectionHeader title={`${t('allEpisodes')} (${data.episodes.length})`} icon="bi-collection-play-fill" />
      {data.episodes.length ? (
        <div className="row g-3">
          {data.episodes.map((e) => <div key={e.id} className="col-md-6 col-lg-4"><EpisodeCard episode={e} /></div>)}
        </div>
      ) : (
        <EmptyState text={t('noEpisodes')} icon="bi-camera-reels" />
      )}
    </div>
  );
};

/** /soar-special/:show/:slug — episode video + written story on one page. */
export const EpisodePage = () => {
  const { show: showSlug, slug } = useParams();
  const { language, t } = useLanguage();
  const { data, loading, error, reload } = useApi(`/api/episodes/${showSlug}/${encodeURIComponent(slug)}`);
  const ep = data && data.episode;
  const title = ep ? pick(ep, 'title', language) : '';
  useSeo({
    title,
    description: ep ? pick(ep, 'description', language) : '',
    image: ep && (ep.thumbnail_url || `https://i.ytimg.com/vi/${ep.youtube_id}/hqdefault.jpg`),
    type: 'video.episode',
  });
  if (loading) return <div className="container-xl py-4"><PageSkeleton count={4} /></div>;
  if (error && error.status === 404) return <NotFound />;
  if (error) return <div className="container-xl py-5"><ErrorState onRetry={reload} /></div>;
  const show = data.show;
  const article = paragraphs(pick(ep, 'article', language));
  return (
    <div className="container-xl py-4">
      <Crumbs items={[{ to: '/soar-special', label: t('soarSpecialTitle') }, { to: `/soar-special/${showSlug}`, label: pick(show, 'name', language) }, { label: title }]} />
      <div className="row g-4">
        <article className="col-lg-8 article">
          <span className="news-label">{pick(show, 'name', language)}{ep.episode_number ? ` · ${t('episode')} ${ep.episode_number}` : ''}</span>
          <h1 className="article-title">{title}</h1>
          <div className="article-meta">
            <span><i className="bi bi-calendar-event me-1"></i>{formatDate(ep.episode_date, language, { day: 'numeric', month: 'long', year: 'numeric' })}</span>
          </div>
          <div className="ratio ratio-16x9 episode-player" data-testid="episode-player">
            <iframe
              src={youtubeEmbed(ep.youtube_id)}
              title={title}
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            ></iframe>
          </div>
          <a href={youtubeWatch(ep.youtube_id)} target="_blank" rel="noopener noreferrer" className="btn btn-danger btn-sm mt-2"><i className="bi bi-youtube me-1"></i>{t('watchOnYoutube')}</a>
          {pick(ep, 'description', language) && <p className="article-summary mt-3">{pick(ep, 'description', language)}</p>}
          {article.length > 0 && (
            <section className="mt-4">
              <h2 className="sub-head">{t('episodeStory')}</h2>
              <div className="article-body">{article.map((p, i) => <p key={i}>{p}</p>)}</div>
            </section>
          )}
          <ShareButtons title={title} />
        </article>
        <aside className="col-lg-4">
          <h2 className="sub-head">{t('moreEpisodes')}</h2>
          <div className="d-flex flex-column gap-3">
            {data.more.map((e) => <EpisodeCard key={e.id} episode={e} />)}
            {!data.more.length && <EmptyState text={t('noEpisodes')} icon="bi-camera-reels" />}
          </div>
        </aside>
      </div>
    </div>
  );
};

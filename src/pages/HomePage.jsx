import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useSite } from '../context/SiteContext';
import { useApi } from '../hooks/useApi';
import { useSeo } from '../utils/seo';
import { pick } from '../utils/format';
import { UTTARAKHAND_DISTRICTS } from '../data/constants';
import BreakingTicker from '../components/BreakingTicker';
import HeroFeatured from '../components/HeroFeatured';
import NewsCard from '../components/NewsCard';
import SectionHeader from '../components/SectionHeader';
import WeatherWidget from '../components/WeatherWidget';
import QuoteWidget from '../components/QuoteWidget';
import SocialSection from '../components/SocialSection';
import LatestPublished from '../components/LatestPublished';
import AdBanner from '../components/ads/AdBanner';
import AdContactStrip from '../components/ads/AdContactStrip';
import VideoCard from '../components/VideoCard';
import EpisodeCard from '../components/EpisodeCard';
import ShowCard from '../components/ShowCard';
import BloodDonorHighlight from '../components/blood/BloodDonorHighlight';
import { EmptyState, ErrorState, Loader } from '../components/common/States';

/** Lead story card + compact list. */
const LeadBlock = ({ items }) => {
  if (!items || !items.length) return <EmptyState />;
  const [lead, ...rest] = items;
  return (
    <div className="row g-3">
      <div className="col-md-6"><NewsCard article={lead} /></div>
      <div className="col-md-6 d-flex flex-column gap-2">
        {rest.slice(0, 5).map((a) => <NewsCard key={a.id} article={a} variant="list" />)}
      </div>
    </div>
  );
};

const HomePage = () => {
  const { language, t } = useLanguage();
  const { settings, shows } = useSite();
  const { data, loading, error, reload } = useApi('/api/home');
  const { data: videos } = useApi('/api/videos');

  useSeo({ title: '', description: settings.seoDescription });

  const showName = (slug) => pick(shows.find((s) => s.slug === slug), 'name', language);

  return (
    <div className="home container-xl py-3">
      <BreakingTicker />

      {loading && <Loader />}
      {error && <ErrorState onRetry={reload} />}

      {data && (
        <>
          <HeroFeatured stories={data.featured} />

          <div className="my-4"><AdBanner slot="home-top" /></div>

          {settings.showQuote !== false && (
            <div className="my-4"><QuoteWidget /></div>
          )}

          {settings.showLatest !== false && (
            <div className="my-4"><LatestPublished items={data.latest} /></div>
          )}

          <AdContactStrip />

          {settings.showBloodDonors !== false && (
            <div className="my-4"><BloodDonorHighlight /></div>
          )}

          <div className="row g-4 mt-1">
            <div className="col-lg-8">
              <section className="home-section" id="uttarakhand">
                <SectionHeader title={t('uttarakhandNews')} icon="bi-geo-alt-fill" to="/uttarakhand" />
                <div className="district-chips mb-3">
                  {UTTARAKHAND_DISTRICTS.map((d) => (
                    <Link key={d.slug} to={`/uttarakhand/${d.slug}`} className="district-chip">{language === 'hi' ? d.hi : d.en}</Link>
                  ))}
                </div>
                <LeadBlock items={data.uttarakhand} />
              </section>

              <div className="mb-4"><AdBanner slot="home-mid" /></div>

              <section className="home-section" id="pithoragarh">
                <SectionHeader title={t('pithoragarhNews')} icon="bi-pin-map-fill" to="/pithoragarh" />
                <LeadBlock items={data.pithoragarh} />
              </section>

              <section className="home-section" id="soar-special">
                <SectionHeader title={t('soarSpecialTitle')} icon="bi-camera-reels-fill" to="/soar-special" />
                <p className="text-muted small mt-n2">{t('soarSpecialSub')}</p>
                <div className="row g-3 mb-3">
                  {shows.map((s) => (
                    <div className="col-6 col-md-3" key={s.slug}><ShowCard show={s} /></div>
                  ))}
                </div>
                {data.episodes.length > 0 ? (
                  <>
                    <h3 className="sub-head">{t('latestEpisodes')}</h3>
                    <div className="row g-3">
                      {data.episodes.slice(0, 4).map((e) => (
                        <div className="col-md-6" key={e.id}><EpisodeCard episode={e} showName={showName(e.show_slug)} /></div>
                      ))}
                    </div>
                  </>
                ) : (
                  <EmptyState text={t('noEpisodes')} icon="bi-camera-reels" />
                )}
              </section>

              <section className="home-section" id="national">
                <SectionHeader title={t('nationalNews')} icon="bi-flag-fill" to="/category/national" />
                <div className="row g-3">
                  {data.national.map((a) => <div className="col-md-6" key={a.id}><NewsCard article={a} /></div>)}
                </div>
                {!data.national.length && <EmptyState />}
              </section>

              <div className="row g-4">
                <section className="col-md-6 home-section">
                  <SectionHeader title={t('nav_explainer')} icon="bi-lightbulb-fill" to="/category/explainer" as="h2" />
                  <div className="d-flex flex-column gap-2">
                    {data.explainer.map((a) => <NewsCard key={a.id} article={a} variant="list" />)}
                    {!data.explainer.length && <EmptyState />}
                  </div>
                </section>
                <section className="col-md-6 home-section">
                  <SectionHeader title={t('nav_aapkiKalam')} icon="bi-pen-fill" to="/category/aapki-kalam" as="h2" />
                  <div className="d-flex flex-column gap-2">
                    {data.aapkiKalam.map((a) => <NewsCard key={a.id} article={a} variant="list" />)}
                    {!data.aapkiKalam.length && <EmptyState />}
                  </div>
                </section>
              </div>
            </div>

            <aside className="col-lg-4">
              <div className="sidebar-sticky d-flex flex-column gap-3">
                {settings.showWeather !== false && <WeatherWidget />}
                <AdBanner slot="home-side" variant="tall" />
              </div>
            </aside>
          </div>

          <section className="home-section mt-4" id="connect">
            <SectionHeader title={t('connectWithUs')} icon="bi-share-fill" />
            <SocialSection />
          </section>

          <section className="home-section" id="videos">
            <SectionHeader title={t('latestVideos')} icon="bi-youtube" />
            {videos && videos.length > 0 ? (
              <div className="row g-3">
                {videos.slice(0, 8).map((v) => (
                  <div className="col-6 col-md-4 col-lg-3" key={v.id}><VideoCard video={v} /></div>
                ))}
              </div>
            ) : (
              <EmptyState text={t('noVideos')} icon="bi-youtube" />
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default HomePage;

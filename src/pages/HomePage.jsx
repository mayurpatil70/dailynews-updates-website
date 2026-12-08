import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useSite } from '../context/SiteContext';
import { useApi } from '../hooks/useApi';
import { useSeo } from '../utils/seo';
import { pick } from '../utils/format';
import { UTTARAKHAND_DISTRICTS } from '../data/constants';
import BreakingTicker from '../components/BreakingTicker';
import NewsCard from '../components/NewsCard';
import SectionHeader from '../components/SectionHeader';
import WeatherWidget from '../components/WeatherWidget';
import QuoteWidget from '../components/QuoteWidget';
import SocialSection from '../components/SocialSection';
import LatestPublished from '../components/LatestPublished';
import AdBanner from '../components/ads/AdBanner';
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

/** Row of up to four story cards. */
const CardGrid = ({ items }) => {
  if (!items || !items.length) return <EmptyState />;
  return (
    <div className="row g-3">
      {items.slice(0, 4).map((a) => (
        <div className="col-sm-6 col-lg-3" key={a.id}><NewsCard article={a} /></div>
      ))}
    </div>
  );
};

const Ad = ({ slot }) => <div className="my-4"><AdBanner slot={slot} /></div>;

/**
 * Homepage order (top bar, navbar and breaking news stay as they are):
 * Header ad · ताज़ा प्रकाशित · आज का विचार · ad · पिथौरागढ़ की खबरें · रक्तदाता अभियान · ad · उत्तराखंड की खबरें ·
 * सोर स्पेशल · हेल्थ · आपकी कलम · संस्कृति · मौसम · ad · हमसे जुड़ें · नवीनतम YouTube वीडियो · ad
 * Every section can be switched off in Admin → Site Settings → Homepage.
 */
const HomePage = () => {
  const { language, t } = useLanguage();
  const { settings, shows } = useSite();
  const { data, loading, error, reload } = useApi('/api/home');
  const { data: videos } = useApi(settings.showVideos !== false ? '/api/videos' : null, { skip: settings.showVideos === false });

  useSeo({ title: '', description: settings.seoDescription, image: settings.ogImageUrl, home: true });

  const show = (key) => settings[key] !== false;
  const showName = (slug) => pick(shows.find((s) => s.slug === slug), 'name', language);

  return (
    <div className="home container-xl py-3">
      <BreakingTicker />

      <div className="my-3"><AdBanner slot="home-header" /></div>

      {loading && <Loader />}
      {error && <ErrorState onRetry={reload} />}

      {data && (
        <>
          {show('showLatest') && (
            <div className="my-4">
              {data.latest.length ? <LatestPublished items={data.latest} /> : (
                <section className="home-section" id="latest">
                  <SectionHeader title={t('latestPublished')} icon="bi-lightning-charge-fill" />
                  <EmptyState />
                </section>
              )}
            </div>
          )}

          {show('showQuote') && <div className="my-4"><QuoteWidget /></div>}

          <Ad slot="home-1" />

          {show('showPithoragarh') && (
            <section className="home-section" id="pithoragarh">
              <SectionHeader title={t('pithoragarhNews')} icon="bi-pin-map-fill" to="/pithoragarh" />
              <LeadBlock items={data.pithoragarh} />
            </section>
          )}

          {show('showBloodDonors') && <div className="my-4"><BloodDonorHighlight /></div>}

          <Ad slot="home-2" />

          {show('showUttarakhand') && (
            <section className="home-section" id="uttarakhand">
              <SectionHeader title={t('uttarakhandNews')} icon="bi-geo-alt-fill" to="/uttarakhand" />
              <div className="district-chips mb-3">
                {UTTARAKHAND_DISTRICTS.map((d) => (
                  <Link key={d.slug} to={`/uttarakhand/${d.slug}`} className="district-chip">{language === 'hi' ? d.hi : d.en}</Link>
                ))}
              </div>
              <LeadBlock items={data.uttarakhand} />
            </section>
          )}

          {show('showSoarSpecial') && (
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
                      <div className="col-md-6 col-lg-3" key={e.id}><EpisodeCard episode={e} showName={showName(e.show_slug)} /></div>
                    ))}
                  </div>
                </>
              ) : (
                <EmptyState text={t('noEpisodes')} icon="bi-camera-reels" />
              )}
            </section>
          )}

          {show('showHealth') && (
            <section className="home-section" id="health" data-testid="home-health">
              <SectionHeader title={t('healthNews')} icon="bi-heart-pulse-fill" to="/category/health" />
              <CardGrid items={data.health} />
            </section>
          )}

          {show('showAapkiKalam') && (
            <section className="home-section" id="aapki-kalam">
              <SectionHeader title={t('nav_aapkiKalam')} icon="bi-pen-fill" to="/category/aapki-kalam" />
              <CardGrid items={data.aapkiKalam} />
            </section>
          )}

          {show('showSanskriti') && (
            <section className="home-section" id="sanskriti" data-testid="home-sanskriti">
              <SectionHeader title={t('sanskritiNews')} icon="bi-flower1" to="/category/sanskriti" />
              <CardGrid items={data.sanskriti} />
            </section>
          )}

          {show('showWeather') && (
            <div className="row justify-content-center my-4" id="weather">
              <div className="col-md-9 col-lg-6"><WeatherWidget /></div>
            </div>
          )}

          <Ad slot="home-3" />

          {show('showSocial') && (
            <section className="home-section mt-4" id="connect">
              <SectionHeader title={t('connectWithUs')} icon="bi-share-fill" />
              <SocialSection />
            </section>
          )}

          {show('showVideos') && (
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
          )}

          <Ad slot="home-bottom" />
        </>
      )}
    </div>
  );
};

export default HomePage;

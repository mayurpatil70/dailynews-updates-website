import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { formatDate, pick } from '../utils/format';
import { youtubeThumb, youtubeWatch } from '../utils/youtube';
import SafeImage from './common/SafeImage';

/**
 * Soar Special episode card. Thumbnail click → opens the video on YouTube.
 * "Read story" → episode page with embedded video + written article.
 */
const EpisodeCard = ({ episode, showName }) => {
  const { language, t } = useLanguage();
  const title = pick(episode, 'title', language);
  const desc = pick(episode, 'description', language);
  const page = `/soar-special/${episode.show_slug}/${episode.slug}`;
  return (
    <article className="episode-card" data-testid="episode-card">
      <a href={youtubeWatch(episode.youtube_id)} target="_blank" rel="noopener noreferrer" className="video-thumb" aria-label={`${t('watchOnYoutube')}: ${title}`}>
        <SafeImage src={episode.thumbnail_url || youtubeThumb(episode.youtube_id)} alt={title} />
        <span className="video-play" aria-hidden="true"><i className="bi bi-play-fill"></i></span>
        {episode.episode_number ? <span className="episode-no">{t('episode')} {episode.episode_number}</span> : null}
      </a>
      <div className="episode-body">
        {showName && <span className="news-label">{showName}</span>}
        <h3 className="episode-title"><Link to={page}>{title}</Link></h3>
        {desc && <p className="episode-desc">{desc}</p>}
        <div className="episode-foot">
          <span className="news-meta"><i className="bi bi-calendar-event me-1"></i>{formatDate(episode.episode_date, language)}</span>
          <Link to={page} className="episode-read">{t('readStory')} <i className="bi bi-arrow-right"></i></Link>
        </div>
      </div>
    </article>
  );
};

export default EpisodeCard;

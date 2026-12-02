import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { pick } from '../utils/format';
import { youtubeThumb, youtubeWatch } from '../utils/youtube';
import SafeImage from './common/SafeImage';

/** YouTube video card: shows the video's thumbnail and opens the video on YouTube. */
const VideoCard = ({ video }) => {
  const { language, t } = useLanguage();
  const id = video.youtube_id;
  const title = pick(video, 'title', language) || t('watchOnYoutube');
  return (
    <a href={youtubeWatch(id)} target="_blank" rel="noopener noreferrer" className="video-card" title={title} data-testid="video-card">
      <div className="video-thumb">
        <SafeImage src={video.thumbnail_url || youtubeThumb(id)} alt={title} />
        <span className="video-play" aria-hidden="true"><i className="bi bi-play-fill"></i></span>
      </div>
      <div className="video-title">{title}</div>
      <div className="video-cta"><i className="bi bi-youtube me-1"></i>{t('watchOnYoutube')}</div>
    </a>
  );
};

export default VideoCard;

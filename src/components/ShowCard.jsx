import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { SHOW_META } from '../data/constants';
import { pick } from '../utils/format';
import SafeImage from './common/SafeImage';

const ShowCard = ({ show, count }) => {
  const { language, t } = useLanguage();
  const meta = SHOW_META[show.slug] || {};
  return (
    <Link to={`/soar-special/${show.slug}`} className="show-card" style={{ '--show-color': meta.color || '#c8232c' }} data-testid="show-card">
      <div className="show-card-img">
        <SafeImage src={show.image_url} alt="" />
      </div>
      <div className="show-card-body">
        <span className="show-card-icon"><i className={`bi ${meta.icon || 'bi-camera-reels'}`}></i></span>
        <div className="min-w-0">
          <h3 className="show-card-name">{pick(show, 'name', language)}</h3>
          <p className="show-card-tag">{pick(show, 'tagline', language)}</p>
          {typeof count === 'number' && <span className="show-card-count">{count} {t('episodes')}</span>}
        </div>
      </div>
    </Link>
  );
};

export default ShowCard;

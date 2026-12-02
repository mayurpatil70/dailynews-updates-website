import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { BLOOD_GROUPS } from '../../data/constants';
import { useApi } from '../../hooks/useApi';

/** Prominent homepage banner for the Blood Donor Initiative. */
const BloodDonorHighlight = () => {
  const { t } = useLanguage();
  const { data: stats } = useApi('/api/donors/stats');
  return (
    <section className="blood-hero" aria-label={t('bloodTitle')} data-testid="blood-highlight">
      <div className="blood-hero-head">
        <span className="blood-hero-icon"><i className="bi bi-droplet-fill"></i></span>
        <div>
          <h2 className="blood-hero-title">{t('bloodTitle')}</h2>
          <p className="blood-hero-sub">{t('bloodTagline')}</p>
        </div>
      </div>
      <div className="blood-groups">
        {BLOOD_GROUPS.map((g) => (
          <Link key={g.code} to={`/blood-donors/${g.slug}`} className="blood-group-chip" data-testid={`group-${g.slug}`}>
            <span className="bg-code">{g.code}</span>
            <span className="bg-count">{stats ? stats[g.code]?.total ?? 0 : '–'} {t('bloodDonors')}</span>
          </Link>
        ))}
      </div>
      <div className="d-flex flex-wrap gap-2 mt-3">
        <Link to="/blood-donors#register" className="btn btn-light text-danger fw-bold"><i className="bi bi-person-plus-fill me-1"></i>{t('bloodRegister')}</Link>
        <Link to="/blood-donors#search" className="btn btn-outline-light fw-bold"><i className="bi bi-search me-1"></i>{t('bloodFind')}</Link>
      </div>
    </section>
  );
};

export default BloodDonorHighlight;

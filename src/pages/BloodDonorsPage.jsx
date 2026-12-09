import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api, toQuery } from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import { BLOOD_GROUPS, DISTRICTS, districtBySlug, groupBySlug } from '../data/constants';
import { useApi } from '../hooks/useApi';
import { useSeo } from '../utils/seo';
import DonorForm from '../components/blood/DonorForm';
import DonorList from '../components/blood/DonorList';
import { ErrorState, Loader, NotFound } from '../components/common/States';
import { scrollToElement } from '../utils/smoothScroll';

/** /blood-donors and /blood-donors/:group — donor directory search + registration form. */
const BloodDonorsPage = () => {
  const { group: groupSlug } = useParams();
  const { language, t } = useLanguage();
  const location = useLocation();
  const routeGroup = groupSlug ? groupBySlug(groupSlug) : null;
  const [district, setDistrict] = useState('pithoragarh');
  const [group, setGroup] = useState(routeGroup ? routeGroup.code : '');
  const [searched, setSearched] = useState({ district: 'pithoragarh', group: routeGroup ? routeGroup.code : '' });
  const [state, setState] = useState({ items: [], loading: true, error: null });
  const { data: stats, reload: reloadStats } = useApi('/api/donors/stats');

  useSeo({ title: routeGroup ? t('bloodGroupDonors', { group: routeGroup.code }) : t('bloodTitle'), description: t('bloodTagline') });

  useEffect(() => {
    if (routeGroup) setGroup(routeGroup.code);
  }, [routeGroup]);

  const run = async (d = district, g = group) => {
    setSearched({ district: d, group: g });
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const items = await api(`/api/donors${toQuery({ group: g, district: d })}`);
      setState({ items, loading: false, error: null });
    } catch (error) {
      setState({ items: [], loading: false, error });
    }
  };

  useEffect(() => {
    if (groupSlug && !routeGroup) return;
    run(district, routeGroup ? routeGroup.code : group);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupSlug]);

  useEffect(() => {
    if (location.hash) {
      const el = document.getElementById(location.hash.slice(1));
      if (el) setTimeout(() => scrollToElement(el), 80);
    }
  }, [location.hash]);

  if (groupSlug && !routeGroup) return <NotFound />;

  const dLabel = district ? (language === 'hi' ? districtBySlug(district)?.hi : districtBySlug(district)?.en) || t('otherDistrict') : t('bloodAllDistrictsShort');
  const total = stats ? Object.values(stats).reduce((n, s) => n + s.total, 0) : null;

  return (
    <div className="container-xl py-4 blood-page">
      <nav aria-label="breadcrumb">
        <ol className="breadcrumb small">
          <li className="breadcrumb-item"><Link to="/">{t('nav_home')}</Link></li>
          <li className="breadcrumb-item active" aria-current="page">{t('bloodTitle')}</li>
        </ol>
      </nav>

      <header className="blood-hero mb-4">
        <div className="blood-hero-head mb-0">
          <span className="blood-hero-icon"><i className="bi bi-droplet-fill"></i></span>
          <div>
            <h1 className="blood-hero-title">{t('bloodTitle')}</h1>
            <p className="blood-hero-sub">{t('bloodTagline')}{total !== null && <> · <strong>{total}</strong> {t('bloodDonors')}</>}</p>
          </div>
        </div>
      </header>

      <div className="row g-4">
        <div className="col-lg-7" id="search">
          <h2 className="directory-title">{t('bloodDirectoryTitle')}</h2>
          <section className="soft-card" data-testid="donor-directory">
            <h3 className="soft-card-title">{t('bloodSearchTitle')}</h3>
            <p className="text-muted">{t('bloodDirectorySub')}</p>
            <form onSubmit={(e) => { e.preventDefault(); run(); }}>
              <label htmlFor="dir-district" className="donor-label">{t('bloodStep1')}</label>
              <select id="dir-district" className="form-select pill-input mb-3" value={district} onChange={(e) => setDistrict(e.target.value)}>
                <option value="">{t('bloodAllDistrictsShort')}</option>
                {DISTRICTS.map((d) => <option key={d.slug} value={d.slug}>{language === 'hi' ? d.hi : d.en}</option>)}
                <option value="other">{t('otherDistrict')}</option>
              </select>
              <div className="donor-label" id="dir-group-label">{t('bloodStep2')}</div>
              <div className="bg-btn-grid mb-3" role="radiogroup" aria-labelledby="dir-group-label">
                {BLOOD_GROUPS.map((g) => (
                  <button key={g.code} type="button" role="radio" aria-checked={group === g.code} className={`bg-btn ${group === g.code ? 'active' : ''}`} onClick={() => setGroup(group === g.code ? '' : g.code)} data-testid={`dir-${g.slug}`}>
                    {g.code}
                  </button>
                ))}
              </div>
              <button type="submit" className="btn btn-dark pill-btn w-100" data-testid="dir-search">
                {t('bloodSearchBtn')} <i className="bi bi-search ms-1"></i>
              </button>
              <p className="text-center text-muted small mt-2 mb-0">{t('bloodSelected', { district: dLabel, group: group || t('bloodAllGroups') })}</p>
            </form>
          </section>

          <div className="mt-3">
            {state.loading && <Loader />}
            {state.error && <ErrorState onRetry={() => run()} />}
            {!state.loading && !state.error && <DonorList donors={state.items} district={searched.district} />}
            <p className="small text-muted mt-2 mb-0"><i className="bi bi-shield-lock me-1"></i>{t('bloodPrivacyNote')}</p>
          </div>
        </div>
        <div className="col-lg-5" id="register">
          <section className="soft-card">
            <DonorForm key={routeGroup ? routeGroup.code : 'all'} defaultGroup={routeGroup ? routeGroup.code : ''} onDone={reloadStats} />
          </section>
        </div>
      </div>
    </div>
  );
};

export default BloodDonorsPage;

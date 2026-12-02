import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useSite } from '../../context/SiteContext';
import { BLOOD_GROUPS, districtBySlug } from '../../data/constants';
import { EmptyState } from '../common/States';

/** Directory results: heading = district, grouped by blood group, contact button only with donor consent. */
const DonorList = ({ donors, district }) => {
  const { language, t } = useLanguage();
  const { settings } = useSite();
  const dName = (slug) => {
    const d = districtBySlug(slug);
    if (d) return language === 'hi' ? d.hi : d.en;
    return slug === 'other' ? t('otherDistrict') : t('bloodAllDistrictsShort');
  };
  if (!donors.length) return <EmptyState text={t('bloodNoDonors')} icon="bi-droplet" />;
  const groups = BLOOD_GROUPS.map((g) => ({ g, list: donors.filter((d) => d.blood_group === g.code) })).filter((x) => x.list.length);
  return (
    <div className="directory-card" data-testid="donor-list">
      <h3 className="directory-district">{district ? dName(district) : t('bloodAllDistrictsShort')}</h3>
      {groups.map(({ g, list }) => (
        <section key={g.code} className="directory-group">
          <div className="directory-group-head">
            <strong>{t('bloodGroupDonors', { group: g.code })}</strong>
            <small className="text-muted">{t('bloodConfirmNote')}</small>
          </div>
          {list.map((d) => (
            <div key={d.id} className="directory-row">
              <div className="min-w-0">
                <div className="directory-name">{d.full_name}</div>
                <div className="directory-loc">{dName(d.district)}{d.area ? ` · ${d.area}` : ''}</div>
                <div className="d-flex flex-wrap gap-1 mt-1">
                  {d.share_phone && <span className="soft-badge green">{t('bloodContactConsent')}</span>}
                  {!d.available && <span className="soft-badge grey">{t('notAvailable')}</span>}
                </div>
                {!d.share_phone && (
                  <small className="text-muted d-block mt-1">
                    <i className="bi bi-shield-lock me-1"></i>{d.mobile} · {t('bloodContactViaHelpline')}
                    {settings.bloodHelpline && <> — <a href={`tel:${settings.bloodHelpline}`}>{settings.bloodHelpline}</a></>}
                  </small>
                )}
              </div>
              {d.share_phone && (
                <a href={`tel:+91${d.mobile}`} className="btn btn-success pill-btn flex-shrink-0" aria-label={`${t('bloodContact')} ${d.full_name} ${d.mobile}`}>
                  {t('bloodContact')}
                </a>
              )}
            </div>
          ))}
        </section>
      ))}
    </div>
  );
};

export default DonorList;

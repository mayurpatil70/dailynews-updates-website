import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

const SectionHeader = ({ title, icon, to, as: Tag = 'h2', extra }) => {
  const { t } = useLanguage();
  return (
    <div className="section-head">
      <Tag className="section-head-title">
        {icon && <i className={`bi ${icon}`} aria-hidden="true"></i>}
        <span>{title}</span>
      </Tag>
      <div className="d-flex align-items-center gap-2">
        {extra}
        {to && (
          <Link to={to} className="section-head-link">
            {t('viewAll')} <i className="bi bi-arrow-right"></i>
          </Link>
        )}
      </div>
    </div>
  );
};

export default SectionHeader;

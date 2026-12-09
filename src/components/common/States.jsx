import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';

export const Loader = ({ label }) => {
  const { t } = useLanguage();
  return (
    <div className="state-box" role="status">
      <div className="spinner-border text-danger" aria-hidden="true"></div>
      <span className="ms-2">{label || t('loading')}</span>
    </div>
  );
};

/** Card-shaped placeholders shown while a page's data loads (instead of a spinner). */
export const SkeletonCards = ({ count = 6, cols = 'col-md-6 col-lg-4' }) => {
  const { t } = useLanguage();
  return (
    <div className="row g-4" role="status" aria-label={t('loading')} data-testid="skeleton-cards">
      {Array.from({ length: count }, (_, i) => (
        <div className={cols} key={i} aria-hidden="true">
          <div className="sk-card">
            <div className="sk-img skeleton"></div>
            <div className="sk-body">
              <div className="sk-line w40 skeleton"></div>
              <div className="sk-line lg skeleton"></div>
              <div className="sk-line lg w80 skeleton"></div>
              <div className="sk-line w60 skeleton"></div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

/** Whole-page placeholder: a heading bar and a grid of skeleton cards. */
export const PageSkeleton = ({ count = 6 }) => (
  <div className="page-skeleton py-2">
    <div className="sk-line lg skeleton mb-4" style={{ width: 220, height: 26 }} aria-hidden="true"></div>
    <SkeletonCards count={count} />
  </div>
);

export const ErrorState = ({ onRetry, message }) => {
  const { t } = useLanguage();
  return (
    <div className="state-box flex-column text-center">
      <i className="bi bi-exclamation-triangle fs-2 text-danger mb-2"></i>
      <p className="mb-2">{message || t('error')}</p>
      {onRetry && (
        <button type="button" className="btn btn-sm btn-outline-danger" onClick={onRetry}>
          {t('retry')}
        </button>
      )}
    </div>
  );
};

export const EmptyState = ({ text, icon = 'bi-inbox' }) => {
  const { t } = useLanguage();
  return (
    <div className="state-box flex-column text-center">
      <i className={`bi ${icon} fs-2 text-muted mb-2`}></i>
      <p className="mb-0 text-muted">{text || t('noNews')}</p>
    </div>
  );
};

export const NotFound = () => {
  const { t } = useLanguage();
  return (
    <div className="container py-5 text-center">
      <div className="display-4 fw-bold text-danger">404</div>
      <h1 className="h3 fw-bold">{t('notFound')}</h1>
      <p className="text-muted">{t('notFoundText')}</p>
      <Link to="/" className="btn btn-danger">{t('backHome')}</Link>
    </div>
  );
};

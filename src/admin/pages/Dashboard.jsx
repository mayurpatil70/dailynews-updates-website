import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import { useAdmin } from '../AdminContext';
import { categoryBySlug } from '../../data/constants';

const Stat = ({ icon, label, value, sub, to, color = 'danger' }) => (
  <Link to={to} className="stat-card text-decoration-none">
    <span className={`stat-icon text-bg-${color}`}><i className={`bi ${icon}`}></i></span>
    <span>
      <span className="stat-value">{value ?? '–'}</span>
      <span className="stat-label">{label}</span>
      {sub && <span className="stat-sub">{sub}</span>}
    </span>
  </Link>
);

const Dashboard = () => {
  const { user, notify } = useAdmin();
  const [s, setS] = useState(null);
  useEffect(() => {
    api('/api/admin/stats', { admin: true }).then(setS).catch((e) => notify(e.message, 'danger'));
  }, [notify]);
  return (
    <div className="admin-page" data-testid="admin-dashboard">
      <div className="admin-page-head">
        <div>
          <h1 className="admin-title"><i className="bi bi-speedometer2 me-2"></i>Dashboard</h1>
          <p className="text-muted small mb-0">Welcome, {user?.username}. You have full access to every section.</p>
        </div>
        <Link to="/admin/articles" className="btn btn-danger"><i className="bi bi-plus-lg me-1"></i>Add news</Link>
      </div>
      <div className="stat-grid">
        <Stat icon="bi-newspaper" label="News articles" value={s?.articles.total} sub={s && `${s.articles.published} live · ${s.articles.views} views`} to="/admin/articles" />
        <Stat icon="bi-lightning-charge-fill" label="Breaking items" value={s?.breaking.total} sub={s && `${s.breaking.active} active`} to="/admin/breaking" color="warning" />
        <Stat icon="bi-play-btn-fill" label="Soar Special episodes" value={s?.episodes.total} to="/admin/episodes" color="primary" />
        <Stat icon="bi-youtube" label="YouTube videos" value={s?.videos.total} to="/admin/videos" color="danger" />
        <Stat icon="bi-chat-quote-fill" label="Quotes" value={s?.quotes.total} to="/admin/quotes" color="info" />
        <Stat icon="bi-droplet-fill" label="Blood donors" value={s?.donors.total} sub={s && `${s.donors.pending} pending · ${s.donors.approved} approved`} to="/admin/donors" color="danger" />
        <Stat icon="bi-megaphone-fill" label="Advertisements" value={s?.ads?.total} sub={s && s.ads && `${s.ads.active} active · ${s.ads.clicks} clicks`} to="/admin/ads" color="warning" />
        <Stat icon="bi-images" label="Uploaded images" value={s?.media.total} sub={s && `${(s.media.bytes / 1024 / 1024).toFixed(1)} MB`} to="/admin/articles" color="secondary" />
      </div>
      {s && s.donors.pending > 0 && (
        <div className="alert alert-warning mt-3 d-flex align-items-center justify-content-between">
          <span><i className="bi bi-hourglass-split me-2"></i>{s.donors.pending} blood donor registration(s) waiting for approval.</span>
          <Link to="/admin/donors" className="btn btn-sm btn-warning">Review</Link>
        </div>
      )}
      {s && (
        <div className="admin-card mt-3">
          <h2 className="admin-card-title">Articles by section</h2>
          <div className="d-flex flex-wrap gap-2">
            {s.byCategory.map((c) => (
              <span key={c.category} className="badge text-bg-light border fs-6 fw-normal">{categoryBySlug(c.category)?.en || c.category}: <strong>{c.n}</strong></span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;

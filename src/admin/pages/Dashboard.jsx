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
  const [account, setAccount] = useState(null);
  useEffect(() => {
    api('/api/admin/stats', { admin: true }).then(setS).catch((e) => notify(e.message, 'danger'));
    api('/api/admin/account', { admin: true }).then(setAccount).catch(() => {});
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
      {account && account.usingDefaultPassword && (
        <div className="alert alert-danger d-flex align-items-center justify-content-between gap-2 flex-wrap" data-testid="default-password-warning">
          <span>
            <i className="bi bi-shield-exclamation me-2"></i>
            <strong>Security:</strong> the admin panel still uses the default password, which is written in the project's source code.
            Change it now so nobody else can log in.
          </span>
          <Link to="/admin/password" className="btn btn-sm btn-danger">Change password</Link>
        </div>
      )}
      <div className="stat-grid">
        <Stat icon="bi-graph-up-arrow" label="Page views today" value={s?.traffic?.today} sub={s && s.traffic && `${s.traffic.visitors_today} visitors · ${s.traffic.week} views this week`} to="/admin/analytics" color="success" />
        <Stat icon="bi-envelope-paper-fill" label="Messages" value={s?.messages?.total} sub={s && s.messages && `${s.messages.unread} new`} to="/admin/messages" color="info" />
        <Stat icon="bi-newspaper" label="News articles" value={s?.articles.total} sub={s && `${s.articles.published} live · ${s.articles.views} views`} to="/admin/articles" />
        <Stat icon="bi-lightning-charge-fill" label="Breaking items" value={s?.breaking.total} sub={s && `${s.breaking.active} active`} to="/admin/breaking" color="warning" />
        <Stat icon="bi-play-btn-fill" label="Soar Special episodes" value={s?.episodes.total} to="/admin/episodes" color="primary" />
        <Stat icon="bi-youtube" label="YouTube videos" value={s?.videos.total} to="/admin/videos" color="danger" />
        <Stat icon="bi-chat-quote-fill" label="Quotes" value={s?.quotes.total} to="/admin/quotes" color="info" />
        <Stat icon="bi-droplet-fill" label="Blood donors" value={s?.donors.total} sub={s && `${s.donors.pending} pending · ${s.donors.approved} approved`} to="/admin/donors" color="danger" />
        <Stat icon="bi-megaphone-fill" label="Advertisements" value={s?.ads?.total} sub={s && s.ads && `${s.ads.active} active · ${s.ads.clicks} clicks`} to="/admin/ads" color="warning" />
        <Stat icon="bi-images" label="Uploaded images" value={s?.media.total} sub={s && `${(s.media.bytes / 1024 / 1024).toFixed(1)} MB`} to="/admin/articles" color="secondary" />
      </div>
      {s && s.messages && s.messages.unread > 0 && (
        <div className="alert alert-info mt-3 d-flex align-items-center justify-content-between">
          <span><i className="bi bi-envelope-exclamation me-2"></i>{s.messages.unread} new message(s) from the Contact / Advertise forms.</span>
          <Link to="/admin/messages" className="btn btn-sm btn-info">Open</Link>
        </div>
      )}
      {s && s.articles.total === 0 && (
        <div className="alert alert-light border mt-3">
          <i className="bi bi-stars me-2 text-danger"></i>The website starts empty — no demo stories or stock photos. Add your first story in <Link to="/admin/articles">News Articles</Link>,
          upload show images in <Link to="/admin/shows">Soar Special Shows</Link> and set the logo / share cover image in <Link to="/admin/settings">Site Settings</Link>.
        </div>
      )}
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

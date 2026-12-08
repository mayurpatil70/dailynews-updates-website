import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAdmin } from './AdminContext';
import { useTheme } from '../context/ThemeContext';

const NAV = [
  { to: '/admin', end: true, icon: 'bi-speedometer2', label: 'Dashboard' },
  { to: '/admin/analytics', icon: 'bi-graph-up-arrow', label: 'Analytics' },
  { to: '/admin/articles', icon: 'bi-newspaper', label: 'News Articles' },
  { to: '/admin/breaking', icon: 'bi-lightning-charge-fill', label: 'Breaking News' },
  { to: '/admin/shows', icon: 'bi-collection-play-fill', label: 'Soar Special Shows' },
  { to: '/admin/episodes', icon: 'bi-play-btn-fill', label: 'Episodes' },
  { to: '/admin/videos', icon: 'bi-youtube', label: 'YouTube Videos' },
  { to: '/admin/ads', icon: 'bi-megaphone-fill', label: 'Advertisements' },
  { to: '/admin/quotes', icon: 'bi-chat-quote-fill', label: 'Daily Quotes' },
  { to: '/admin/donors', icon: 'bi-droplet-fill', label: 'Blood Donors' },
  { to: '/admin/donor-form', icon: 'bi-ui-checks', label: 'Donor Form Builder' },
  { to: '/admin/messages', icon: 'bi-envelope-paper-fill', label: 'Messages' },
  { to: '/admin/settings', icon: 'bi-gear-fill', label: 'Site Settings & SEO' },
  { to: '/admin/password', icon: 'bi-shield-lock-fill', label: 'Update / Reset Password' },
  { to: '/admin/account', icon: 'bi-cloud-arrow-down-fill', label: 'Backup & SEO' },
];

const AdminLayout = () => {
  const { user, logout } = useAdmin();
  const { theme, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname]);

  return (
    <div className="admin-shell">
      <aside className={`admin-side ${open ? 'open' : ''}`}>
        <Link to="/admin" className="admin-brand">
          <img src="/logo.png" alt="" width="36" height="36" />
          <span>Soar Samachar<small>Admin CMS</small></span>
        </Link>
        <nav className="admin-nav">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className="admin-nav-link">
              <i className={`bi ${n.icon}`}></i>{n.label}
            </NavLink>
          ))}
        </nav>
        <div className="admin-side-foot">
          <a href="/" target="_blank" rel="noreferrer" className="admin-nav-link"><i className="bi bi-box-arrow-up-right"></i>View website</a>
          <button type="button" className="admin-nav-link w-100 border-0 bg-transparent text-start" onClick={logout} data-testid="admin-logout"><i className="bi bi-box-arrow-left"></i>Logout</button>
        </div>
      </aside>
      {open && <div className="admin-backdrop" onClick={() => setOpen(false)} aria-hidden="true"></div>}
      <div className="admin-main">
        <header className="admin-top">
          <button type="button" className="btn btn-sm btn-outline-secondary d-lg-none" onClick={() => setOpen(true)} aria-label="Open menu"><i className="bi bi-list"></i></button>
          <span className="small text-muted ms-auto"><i className="bi bi-person-circle me-1"></i>{user?.username} · super admin</span>
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={toggleTheme} aria-label="Toggle theme"><i className={`bi ${theme === 'dark' ? 'bi-sun' : 'bi-moon'}`}></i></button>
        </header>
        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;

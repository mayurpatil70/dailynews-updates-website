import React from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import { useAdmin } from '../AdminContext';

const AccountAdmin = () => {
  const { user, notify } = useAdmin();
  const backup = async () => {
    try {
      const data = await api('/api/admin/backup', { admin: true });
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `soar-samachar-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      notify('Backup downloaded');
    } catch (err) {
      notify(err.message, 'danger');
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <h1 className="admin-title"><i className="bi bi-person-gear me-2"></i>Backup & SEO tools</h1>
      </div>
      <div className="row g-3">
        <div className="col-lg-6">
          <section className="admin-card h-100">
            <h2 className="admin-card-title"><i className="bi bi-shield-lock-fill me-2"></i>Login & password</h2>
            <p className="small text-muted">Signed in as <strong>{user?.username}</strong> (super admin — full permissions).</p>
            <Link to="/admin/password" className="btn btn-danger">Update / Reset Password</Link>
          </section>
        </div>
        <div className="col-lg-6 d-flex flex-column gap-3">
          <section className="admin-card">
            <h2 className="admin-card-title"><i className="bi bi-cloud-arrow-down-fill me-2"></i>Backup</h2>
            <p className="small text-muted">Download all content (news, episodes, quotes, donors, ads, messages, analytics, settings) as a JSON file. The Neon database also keeps automatic point-in-time history for restores.</p>
            <button type="button" className="btn btn-outline-danger" onClick={backup}><i className="bi bi-download me-1"></i>Download backup</button>
          </section>
          <section className="admin-card">
            <h2 className="admin-card-title"><i className="bi bi-google me-2"></i>Google Search Console</h2>
            <p className="small text-muted mb-2">Submit both sitemaps in Google Search Console and Bing Webmaster Tools (they update automatically when you publish):</p>
            <div className="d-flex flex-wrap gap-2 mb-3">
              <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="btn btn-sm btn-outline-secondary"><i className="bi bi-diagram-3 me-1"></i>/sitemap.xml</a>
              <a href="/news-sitemap.xml" target="_blank" rel="noreferrer" className="btn btn-sm btn-outline-secondary"><i className="bi bi-newspaper me-1"></i>/news-sitemap.xml</a>
              <a href="/robots.txt" target="_blank" rel="noreferrer" className="btn btn-sm btn-outline-secondary"><i className="bi bi-robot me-1"></i>/robots.txt</a>
              <a href="/llms.txt" target="_blank" rel="noreferrer" className="btn btn-sm btn-outline-secondary"><i className="bi bi-stars me-1"></i>/llms.txt</a>
            </div>
            <p className="small text-muted mb-0">
              Share previews: WhatsApp, Facebook, X and AI search engines (ChatGPT, Perplexity, Claude…) receive a server-rendered page with
              title, description, cover image, logo and structured data. Set the verification codes and cover image in <a href="/admin/settings">Site Settings</a>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default AccountAdmin;

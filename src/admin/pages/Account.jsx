import React, { useState } from 'react';
import { api } from '../../api/client';
import { useAdmin } from '../AdminContext';

const AccountAdmin = () => {
  const { user, notify, setUser } = useAdmin();
  const [form, setForm] = useState({ currentPassword: '', newUsername: user?.username || '', newPassword: '', confirm: '' });
  const [busy, setBusy] = useState(false);

  const change = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.confirm) {
      notify('New passwords do not match', 'danger');
      return;
    }
    setBusy(true);
    try {
      const r = await api('/api/admin/password', { method: 'PUT', admin: true, body: form });
      setUser((u) => ({ ...u, username: r.username }));
      setForm({ currentPassword: '', newUsername: r.username, newPassword: '', confirm: '' });
      notify('Login details updated ✓');
    } catch (err) {
      notify(err.message, 'danger');
    } finally {
      setBusy(false);
    }
  };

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
        <h1 className="admin-title"><i className="bi bi-person-gear me-2"></i>Account, Backup & SEO tools</h1>
      </div>
      <div className="row g-3">
        <div className="col-lg-6">
          <form className="admin-card h-100" onSubmit={change}>
            <h2 className="admin-card-title"><i className="bi bi-key-fill me-2"></i>Change username / password</h2>
            <p className="small text-muted">Signed in as <strong>{user?.username}</strong> (super admin — full permissions).</p>
            <div className="mb-2"><label className="form-label" htmlFor="a-cur">Current password</label><input id="a-cur" type="password" className="form-control" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} required autoComplete="current-password" /></div>
            <div className="mb-2"><label className="form-label" htmlFor="a-user">Username</label><input id="a-user" className="form-control" value={form.newUsername} onChange={(e) => setForm({ ...form, newUsername: e.target.value })} required autoComplete="username" /></div>
            <div className="mb-2"><label className="form-label" htmlFor="a-new">New password</label><input id="a-new" type="password" className="form-control" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} required minLength={6} autoComplete="new-password" /></div>
            <div className="mb-3"><label className="form-label" htmlFor="a-conf">Confirm new password</label><input id="a-conf" type="password" className="form-control" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} required minLength={6} autoComplete="new-password" /></div>
            <button type="submit" className="btn btn-danger" disabled={busy}>{busy ? 'Saving…' : 'Update login'}</button>
          </form>
        </div>
        <div className="col-lg-6 d-flex flex-column gap-3">
          <section className="admin-card">
            <h2 className="admin-card-title"><i className="bi bi-cloud-arrow-down-fill me-2"></i>Backup</h2>
            <p className="small text-muted">Download all content (news, episodes, quotes, donors, settings) as a JSON file. The Neon database also keeps automatic point-in-time history for restores.</p>
            <button type="button" className="btn btn-outline-danger" onClick={backup}><i className="bi bi-download me-1"></i>Download backup</button>
          </section>
          <section className="admin-card">
            <h2 className="admin-card-title"><i className="bi bi-google me-2"></i>Google Search Console</h2>
            <p className="small text-muted mb-2">Submit this sitemap in Search Console (it updates automatically when you publish):</p>
            <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="btn btn-sm btn-outline-secondary"><i className="bi bi-diagram-3 me-1"></i>/sitemap.xml</a>
          </section>
        </div>
      </div>
    </div>
  );
};

export default AccountAdmin;

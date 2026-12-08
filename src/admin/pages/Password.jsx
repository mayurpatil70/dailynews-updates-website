import React, { useCallback, useEffect, useState } from 'react';
import { api, setToken } from '../../api/client';
import { useAdmin } from '../AdminContext';

export function passwordStrength(pw) {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (pw.length >= 12) score += 1;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  if (!pw) return { score: 0, label: '', cls: '' };
  if (score <= 2) return { score, label: 'Weak', cls: 'bg-danger' };
  if (score === 3) return { score, label: 'Fair', cls: 'bg-warning' };
  if (score === 4) return { score, label: 'Good', cls: 'bg-info' };
  return { score, label: 'Strong', cls: 'bg-success' };
}

const PasswordInput = ({ id, label, value, onChange, autoComplete, show, testid }) => (
  <div className="mb-3">
    <label className="form-label" htmlFor={id}>{label}</label>
    <input id={id} type={show ? 'text' : 'password'} className="form-control" value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} required data-testid={testid} />
  </div>
);

/** Admin → Update / Reset Password */
const PasswordAdmin = () => {
  const { user, notify, setUser, logout } = useAdmin();
  const [info, setInfo] = useState(null);
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ currentPassword: '', newUsername: user?.username || '', newPassword: '', confirmPassword: '' });
  const [resetPw, setResetPw] = useState('');
  const [busy, setBusy] = useState('');

  const load = useCallback(() => api('/api/admin/account', { admin: true }).then(setInfo).catch((e) => notify(e.message, 'danger')), [notify]);
  useEffect(() => {
    load();
  }, [load]);

  const strength = passwordStrength(form.newPassword);
  const mismatch = form.confirmPassword && form.newPassword !== form.confirmPassword;

  const update = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.confirmPassword) {
      notify('New passwords do not match', 'danger');
      return;
    }
    if (form.newPassword.length < 8) {
      notify('New password must be at least 8 characters', 'danger');
      return;
    }
    setBusy('update');
    try {
      const r = await api('/api/admin/password', { method: 'PUT', admin: true, body: form });
      if (r.token) setToken(r.token); // this device stays logged in; other devices are signed out
      setUser((u) => ({ ...u, username: r.username }));
      setForm({ currentPassword: '', newUsername: r.username, newPassword: '', confirmPassword: '' });
      notify('Password updated ✓ — other devices have been logged out');
      load();
    } catch (err) {
      notify(err.message, 'danger');
    } finally {
      setBusy('');
    }
  };

  const reset = async (e) => {
    e.preventDefault();
    if (!window.confirm('Reset the admin login to the default username and password? You will be logged out.')) return;
    setBusy('reset');
    try {
      const r = await api('/api/admin/password/reset', { method: 'POST', admin: true, body: { currentPassword: resetPw } });
      setResetPw('');
      notify(`Login reset to default (username: ${r.username}). Please sign in again.`);
      setTimeout(logout, 1200);
    } catch (err) {
      notify(err.message, 'danger');
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="admin-page" data-testid="admin-password">
      <div className="admin-page-head">
        <div>
          <h1 className="admin-title"><i className="bi bi-shield-lock-fill me-2"></i>Update / Reset Password</h1>
          <p className="text-muted small mb-0">Change the admin username and password, or reset them to the default.</p>
        </div>
      </div>

      {info && (
        <div className={`alert ${info.usingDefault ? 'alert-warning' : 'alert-success'} d-flex align-items-start gap-2`} data-testid="password-status">
          <i className={`bi ${info.usingDefault ? 'bi-exclamation-triangle-fill' : 'bi-shield-check'} fs-5`}></i>
          <div>
            Signed in as <strong>{info.username}</strong> (super admin).{' '}
            {info.usingDefault
              ? 'You are using the DEFAULT password — please set your own password below.'
              : `Custom password in use${info.passwordUpdatedAt ? ` (last changed ${new Date(info.passwordUpdatedAt).toLocaleString('en-IN')})` : ''}.`}
          </div>
        </div>
      )}

      <div className="row g-3">
        <div className="col-lg-7">
          <form className="admin-card h-100" onSubmit={update} data-testid="password-update-form">
            <h2 className="admin-card-title"><i className="bi bi-key-fill me-2"></i>Update password</h2>
            <PasswordInput id="pw-current" label="Current password" value={form.currentPassword} onChange={(v) => setForm({ ...form, currentPassword: v })} autoComplete="current-password" show={show} testid="pw-current" />
            <div className="mb-3">
              <label className="form-label" htmlFor="pw-user">Username</label>
              <input id="pw-user" className="form-control" value={form.newUsername} onChange={(e) => setForm({ ...form, newUsername: e.target.value })} autoComplete="username" required />
              <div className="form-text">Keep it as is, or change it.</div>
            </div>
            <PasswordInput id="pw-new" label="New password" value={form.newPassword} onChange={(v) => setForm({ ...form, newPassword: v })} autoComplete="new-password" show={show} testid="pw-new" />
            {form.newPassword && (
              <div className="mb-3" aria-live="polite">
                <div className="progress" style={{ height: 6 }}>
                  <div className={`progress-bar ${strength.cls}`} style={{ width: `${(strength.score / 5) * 100}%` }}></div>
                </div>
                <small className="text-muted">Strength: {strength.label} · at least 8 characters; mix upper/lower case, numbers and symbols.</small>
              </div>
            )}
            <PasswordInput id="pw-confirm" label="Confirm new password" value={form.confirmPassword} onChange={(v) => setForm({ ...form, confirmPassword: v })} autoComplete="new-password" show={show} testid="pw-confirm" />
            {mismatch && <div className="text-danger small mb-2">Passwords do not match.</div>}
            <div className="form-check mb-3">
              <input id="pw-show" type="checkbox" className="form-check-input" checked={show} onChange={(e) => setShow(e.target.checked)} />
              <label htmlFor="pw-show" className="form-check-label">Show passwords</label>
            </div>
            <button type="submit" className="btn btn-danger" disabled={busy === 'update' || mismatch} data-testid="pw-update">
              {busy === 'update' ? 'Updating…' : <><i className="bi bi-check2-circle me-1"></i>Update password</>}
            </button>
          </form>
        </div>
        <div className="col-lg-5">
          <form className="admin-card mb-3" onSubmit={reset} data-testid="password-reset-form">
            <h2 className="admin-card-title"><i className="bi bi-arrow-counterclockwise me-2"></i>Reset password</h2>
            <p className="small text-muted">Restores the default login (username <code>soarsamachar</code>) and signs you out.</p>
            <PasswordInput id="pw-reset-current" label="Current password" value={resetPw} onChange={setResetPw} autoComplete="current-password" show={show} testid="pw-reset-current" />
            <button type="submit" className="btn btn-outline-danger" disabled={busy === 'reset'} data-testid="pw-reset">
              {busy === 'reset' ? 'Resetting…' : 'Reset to default login'}
            </button>
          </form>
          <section className="admin-card">
            <h2 className="admin-card-title"><i className="bi bi-question-circle me-2"></i>Forgot your password?</h2>
            <p className="small text-muted mb-0">
              In Vercel → Project → Settings → Environment Variables, add <code>ADMIN_RESET_CREDENTIALS</code> = <code>1</code> and redeploy.
              The default login will work again; sign in, set a new password here, then remove that variable and redeploy.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default PasswordAdmin;

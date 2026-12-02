import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAdmin } from './AdminContext';

const AdminLogin = () => {
  const { login } = useAdmin();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [help, setHelp] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(username.trim(), password);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-login">
      <form className="admin-login-card" onSubmit={submit} data-testid="admin-login">
        <div className="text-center mb-3">
          <img src="/logo.png" alt="Soar Samachar" width="72" height="72" className="rounded-circle mb-2" />
          <h1 className="h4 fw-bold mb-0">Soar Samachar</h1>
          <p className="text-muted small">Admin CMS · एडमिन पैनल</p>
        </div>
        {error && <div className="alert alert-danger py-2 small" role="alert">{error}</div>}
        <div className="mb-3">
          <label className="form-label" htmlFor="login-user">Username</label>
          <input id="login-user" className="form-control" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required autoFocus />
        </div>
        <div className="mb-3">
          <label className="form-label" htmlFor="login-pass">Password</label>
          <div className="input-group">
            <input id="login-pass" type={show ? 'text' : 'password'} className="form-control" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
            <button type="button" className="btn btn-outline-secondary" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}><i className={`bi ${show ? 'bi-eye-slash' : 'bi-eye'}`}></i></button>
          </div>
        </div>
        <button type="submit" className="btn btn-danger w-100" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <div className="text-center mt-2">
          <button type="button" className="btn btn-link btn-sm p-0" onClick={() => setHelp((h) => !h)} aria-expanded={help}>Forgot password?</button>
        </div>
        {help && (
          <div className="alert alert-light border small mt-2 mb-0" data-testid="forgot-help">
            Ask the site owner to add <code>ADMIN_RESET_CREDENTIALS=1</code> in Vercel → Settings → Environment Variables and redeploy.
            The default login then works again — sign in and set a new password under <em>Update / Reset Password</em>, then remove the variable.
          </div>
        )}
        <div className="text-center mt-3"><Link to="/" className="small text-muted">← Back to website</Link></div>
      </form>
    </div>
  );
};

export default AdminLogin;

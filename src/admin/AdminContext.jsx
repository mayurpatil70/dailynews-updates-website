import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, getToken, setToken } from '../api/client';

const AdminContext = createContext(null);

export const AdminProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(!!getToken());
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), type === 'danger' ? 7000 : 3500);
  }, []);

  const logout = useCallback(() => {
    setToken('');
    setUser(null);
  }, []);

  useEffect(() => {
    if (!getToken()) return;
    api('/api/admin/me', { admin: true })
      .then((me) => setUser(me))
      .catch(() => setToken(''))
      .finally(() => setChecking(false));
  }, []);

  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener('soar-admin-logout', onLogout);
    return () => window.removeEventListener('soar-admin-logout', onLogout);
  }, []);

  const login = useCallback(async (username, password) => {
    const r = await api('/api/admin/login', { method: 'POST', body: { username, password } });
    setToken(r.token);
    setUser({ username: r.username, role: r.role });
    return r;
  }, []);

  const value = useMemo(() => ({ user, checking, login, logout, notify, setUser }), [user, checking, login, logout, notify]);
  return (
    <AdminContext.Provider value={value}>
      {children}
      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`admin-toast text-bg-${t.type}`} role={t.type === 'danger' ? 'alert' : 'status'} data-testid="admin-toast">
            <i className={`bi ${t.type === 'danger' ? 'bi-exclamation-octagon-fill' : 'bi-check-circle-fill'} me-2`}></i>
            {t.message}
          </div>
        ))}
      </div>
    </AdminContext.Provider>
  );
};

export const useAdmin = () => useContext(AdminContext);

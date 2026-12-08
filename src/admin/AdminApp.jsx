import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminProvider, useAdmin } from './AdminContext';
import AdminLayout from './AdminLayout';
import AdminLogin from './AdminLogin';
import Dashboard from './pages/Dashboard';
import ArticlesAdmin from './pages/Articles';
import BreakingAdmin from './pages/Breaking';
import { EpisodesAdmin, ShowsAdmin } from './pages/SoarSpecial';
import VideosAdmin from './pages/Videos';
import QuotesAdmin from './pages/Quotes';
import AdsAdmin from './pages/Ads';
import DonorsAdmin from './pages/Donors';
import DonorFormBuilder from './pages/DonorFormBuilder';
import SettingsAdmin from './pages/Settings';
import AccountAdmin from './pages/Account';
import PasswordAdmin from './pages/Password';
import MessagesAdmin from './pages/Messages';
import AnalyticsAdmin from './pages/Analytics';

const Gate = () => {
  const { user, checking } = useAdmin();
  if (checking) return <div className="admin-login"><span className="spinner-border text-danger"></span></div>;
  if (!user) return <AdminLogin />;
  return (
    <Routes>
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="articles" element={<ArticlesAdmin />} />
        <Route path="breaking" element={<BreakingAdmin />} />
        <Route path="shows" element={<ShowsAdmin />} />
        <Route path="episodes" element={<EpisodesAdmin />} />
        <Route path="videos" element={<VideosAdmin />} />
        <Route path="quotes" element={<QuotesAdmin />} />
        <Route path="ads" element={<AdsAdmin />} />
        <Route path="donors" element={<DonorsAdmin />} />
        <Route path="donor-form" element={<DonorFormBuilder />} />
        <Route path="messages" element={<MessagesAdmin />} />
        <Route path="analytics" element={<AnalyticsAdmin />} />
        <Route path="settings" element={<SettingsAdmin />} />
        <Route path="account" element={<AccountAdmin />} />
        <Route path="password" element={<PasswordAdmin />} />
        <Route path="login" element={<Navigate to="/admin" replace />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  );
};

/** Everything under /admin. Shows the login form at /admin until signed in. */
const AdminApp = () => (
  <AdminProvider>
    <Gate />
  </AdminProvider>
);

export default AdminApp;

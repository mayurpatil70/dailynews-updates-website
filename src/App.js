import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import { SiteProvider } from './context/SiteContext';
import TopBar from './components/Header/TopBar';
import Navbar from './components/Header/Navbar';
import Footer from './components/Footer/Footer';
import HomePage from './pages/HomePage';
import ListingPage from './pages/ListingPage';
import NewsDetailPage from './pages/NewsDetailPage';
import { EpisodePage, ShowPage, SoarSpecialPage } from './pages/SoarSpecialPages';
import BloodDonorsPage from './pages/BloodDonorsPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import { PrivacyPolicyPage, TermsPage } from './pages/StaticPages';
import { Loader, NotFound } from './components/common/States';
import './App.css';

const AdminApp = lazy(() => import('./admin/AdminApp'));

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

const PublicLayout = ({ children }) => (
  <>
    <a href="#main" className="skip-link">Skip to content</a>
    <TopBar />
    <Navbar />
    <main id="main" className="site-main">{children}</main>
    <Footer />
  </>
);

export const AppRoutes = () => {
  const { pathname } = useLocation();
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return (
      <Suspense fallback={<Loader />}>
        <AdminApp />
      </Suspense>
    );
  }
  return (
    <PublicLayout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/news/:slug" element={<NewsDetailPage />} />
        <Route path="/category/uttarakhand" element={<Navigate to="/uttarakhand" replace />} />
        <Route path="/category/pithoragarh" element={<Navigate to="/pithoragarh" replace />} />
        <Route path="/category/:slug" element={<ListingPage mode="category" />} />
        <Route path="/uttarakhand" element={<ListingPage mode="uttarakhand" />} />
        <Route path="/uttarakhand/:district" element={<ListingPage mode="district" />} />
        <Route path="/pithoragarh" element={<ListingPage mode="pithoragarh" />} />
        <Route path="/search" element={<ListingPage mode="search" />} />
        <Route path="/soar-special" element={<SoarSpecialPage />} />
        <Route path="/soar-special/:show" element={<ShowPage />} />
        <Route path="/soar-special/:show/:slug" element={<EpisodePage />} />
        <Route path="/blood-donors" element={<BloodDonorsPage />} />
        <Route path="/blood-donors/:group" element={<BloodDonorsPage />} />
        <Route path="/about-us" element={<AboutPage />} />
        <Route path="/contact-us" element={<ContactPage />} />
        <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
        <Route path="/terms-conditions" element={<TermsPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </PublicLayout>
  );
};

const App = () => (
  <ThemeProvider>
    <LanguageProvider>
      <SiteProvider>
        <BrowserRouter>
          <ScrollToTop />
          <AppRoutes />
        </BrowserRouter>
      </SiteProvider>
    </LanguageProvider>
  </ThemeProvider>
);

export default App;

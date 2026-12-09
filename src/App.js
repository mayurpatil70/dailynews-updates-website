import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import { SiteProvider } from './context/SiteContext';
import { AdsProvider } from './context/AdsContext';
import AdInterstitial from './components/ads/AdInterstitial';
import AdContactStrip from './components/ads/AdContactStrip';
import AdContactSheet from './components/ads/AdContactSheet';
import QuotesPage from './pages/QuotesPage';
import { useCardMotion } from './utils/motion';
import { usePageTracking } from './utils/analytics';
import { scrollToTop, useSmoothScroll } from './utils/smoothScroll';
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
import { AdvertisePage, DisclaimerPage, PrivacyPolicyPage, TermsPage } from './pages/StaticPages';
import { Loader, NotFound } from './components/common/States';
import './App.css';

const AdminApp = lazy(() => import('./admin/AdminApp'));

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    scrollToTop();
  }, [pathname]);
  return null;
};

const PublicLayout = ({ children }) => {
  useSmoothScroll(true);
  return (
  <>
    <a href="#main" className="skip-link">Skip to content</a>
    <TopBar />
    <Navbar />
    <main id="main" className="site-main">{children}</main>
    <div className="container-xl"><AdContactStrip /></div>
    <Footer />
    <AdInterstitial />
    <AdContactSheet />
  </>
  );
};

export const AppRoutes = () => {
  const { pathname } = useLocation();
  useCardMotion();
  usePageTracking();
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
        <Route path="/paryatan" element={<ListingPage mode="paryatan" />} />
        <Route path="/soar-special" element={<SoarSpecialPage />} />
        <Route path="/soar-special/:show" element={<ShowPage />} />
        <Route path="/soar-special/:show/:slug" element={<EpisodePage />} />
        <Route path="/aaj-ka-vichar" element={<QuotesPage />} />
        <Route path="/thought-of-the-day" element={<QuotesPage />} />
        <Route path="/blood-donors" element={<BloodDonorsPage />} />
        <Route path="/blood-donors/:group" element={<BloodDonorsPage />} />
        <Route path="/about-us" element={<AboutPage />} />
        <Route path="/contact-us" element={<ContactPage />} />
        <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
        <Route path="/terms-conditions" element={<TermsPage />} />
        <Route path="/disclaimer" element={<DisclaimerPage />} />
        <Route path="/advertise-with-us" element={<AdvertisePage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </PublicLayout>
  );
};

const App = () => (
  <ThemeProvider>
    <LanguageProvider>
      <SiteProvider>
        <AdsProvider>
          <BrowserRouter>
            <ScrollToTop />
            <AppRoutes />
          </BrowserRouter>
        </AdsProvider>
      </SiteProvider>
    </LanguageProvider>
  </ThemeProvider>
);

export default App;

import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext';
import { LanguageProvider } from '../context/LanguageContext';
import { SiteProvider } from '../context/SiteContext';
import { AdsProvider } from '../context/AdsContext';
import { AppRoutes } from '../App';
import { BOOT, mockFetch } from '../testing/fixtures';

const ADS = [
  { id: 1, title_en: 'First Ad', title_hi: 'पहला विज्ञापन', image_url: '/a1.png', link_url: 'https://a.example', ad_type: 'paid', placement: 'both' },
  { id: 2, title_en: 'Second Ad', title_hi: 'दूसरा विज्ञापन', image_url: '/a2.png', link_url: '', phone: '+91 1', ad_type: 'area', area: 'Pithoragarh', placement: 'popup' },
  { id: 3, title_en: 'Banner Only', title_hi: '', image_url: '/a3.png', link_url: '', ad_type: 'paid', placement: 'banner' },
];

const renderAt = (path = '/') =>
  render(
    <ThemeProvider>
      <LanguageProvider>
        <SiteProvider>
          <AdsProvider>
            <MemoryRouter initialEntries={[path]}>
              <AppRoutes />
            </MemoryRouter>
          </AdsProvider>
        </SiteProvider>
      </LanguageProvider>
    </ThemeProvider>
  );

const withSettings = (extra) => ({ ...BOOT, settings: { ...BOOT.settings, adPhone: '+91 93899 25581', adContactHi: 'अपने क्षेत्र की खबरें तथा उचित दरों में विज्ञापन ( प्रचार ) हेतु सम्पर्क करें', adContactEn: 'For news from your area and advertising, contact', ...extra } });

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem('soar-lang', 'en');
  window.scrollTo = jest.fn();
});

test('no popup on first page load; popup ad appears when opening a news story, X closes it', async () => {
  mockFetch({ '/api/ads': ADS, '/api/bootstrap': withSettings() });
  renderAt('/');
  const latest = await screen.findByTestId('latest-published');
  await screen.findAllByTestId(/ad-slot-/);
  expect(screen.queryByTestId('ad-popup')).toBeNull();
  fireEvent.click(latest.querySelector('.latest-card-title a'));
  const pop = await screen.findByTestId('ad-popup');
  expect(pop).toHaveTextContent('First Ad');
  expect(screen.getByTestId('ad-timer')).toHaveTextContent('Closes in 5s');
  expect(screen.getByTestId('ad-popup-link')).toHaveAttribute('href', '/api/ads/1/go');
  fireEvent.click(screen.getByTestId('ad-close'));
  expect(screen.queryByTestId('ad-popup')).toBeNull();
});

test('popup ads rotate one by one and start again after the last (banner-only ads excluded)', async () => {
  mockFetch({ '/api/ads': ADS, '/api/bootstrap': withSettings(), '/api/articles': { items: [], total: 0 } });
  const { container } = renderAt('/');
  await screen.findByTestId('latest-published');
  await screen.findAllByTestId(/ad-slot-/);
  const seen = [];
  const go = async (sel) => {
    fireEvent.click(container.querySelector(sel));
    const pop = await screen.findByTestId('ad-popup');
    seen.push(pop.querySelector('[data-testid="ad-popup-title"]').textContent);
    fireEvent.click(screen.getByTestId('ad-close'));
  };
  await go('a.nav-item-link[href="/category/national"]');
  await go('a.nav-item-link[href="/pithoragarh"]');
  await go('a.nav-item-link[href="/category/explainer"]');
  expect(seen).toEqual(['First Ad', 'Second Ad', 'First Ad']);
});

test('popup closes automatically after the configured seconds', async () => {
  mockFetch({ '/api/ads': ADS, '/api/bootstrap': withSettings({ adPopupSeconds: '1' }), '/api/articles': { items: [], total: 0 } });
  const { container } = renderAt('/');
  await screen.findByTestId('latest-published');
  await screen.findAllByTestId(/ad-slot-/);
  fireEvent.click(container.querySelector('a.nav-item-link[href="/pithoragarh"]'));
  expect(await screen.findByTestId('ad-popup')).toHaveTextContent('Closes in 1s');
  await waitFor(() => expect(screen.queryByTestId('ad-popup')).toBeNull(), { timeout: 3000 });
});

test('popup can be switched off from settings', async () => {
  mockFetch({ '/api/ads': ADS, '/api/bootstrap': withSettings({ adPopupEnabled: false }), '/api/articles': { items: [], total: 0 } });
  const { container } = renderAt('/');
  await screen.findByTestId('latest-published');
  await screen.findAllByTestId(/ad-slot-/);
  fireEvent.click(container.querySelector('a.nav-item-link[href="/pithoragarh"]'));
  await screen.findByText('Pithoragarh News', { selector: 'h1 span' });
  expect(screen.queryByTestId('ad-popup')).toBeNull();
});

test('banner slots show banner ads; empty slots invite advertisers with the phone number', async () => {
  mockFetch({ '/api/ads': ADS, '/api/bootstrap': withSettings() });
  renderAt('/');
  await waitFor(() => expect(screen.getByTestId('ad-slot-home-header').querySelector('img')).not.toBeNull());
  const top = screen.getByTestId('ad-slot-home-header');
  expect(['/a1.png', '/a3.png']).toContain(top.querySelector('img').getAttribute('src'));
  expect(top.getAttribute('href')).toMatch(/^\/api\/ads\/[13]\/go$/);
});

test('empty ad slot + contact strip show the advertisement phone number', async () => {
  mockFetch({ '/api/ads': [], '/api/bootstrap': withSettings() });
  renderAt('/');
  const slot = await screen.findByTestId('ad-slot-home-header');
  expect(slot).toHaveTextContent('Your advertisement here');
  expect(slot).toHaveAttribute('href', 'tel:+919389925581');
  const strips = screen.getAllByTestId('ad-contact');
  expect(strips[0]).toHaveTextContent('+91 93899 25581');
});

test('Hindi: advertisement contact strip text', async () => {
  localStorage.setItem('soar-lang', 'hi');
  mockFetch({ '/api/ads': [], '/api/bootstrap': withSettings() });
  renderAt('/');
  const strip = (await screen.findAllByTestId('ad-contact'))[0];
  expect(strip).toHaveTextContent('विज्ञापन');
  expect(strip).toHaveTextContent('अपने क्षेत्र की खबरें तथा उचित दरों में विज्ञापन ( प्रचार ) हेतु सम्पर्क करें :-');
  expect(screen.getAllByTestId('ad-contact-phone')[0]).toHaveAttribute('href', 'tel:+919389925581');
});

test('Most Read removed; आज का विचार is a standalone section linking to its own page; Latest Published grid', async () => {
  mockFetch({ '/api/ads': [], '/api/bootstrap': withSettings(), '/api/quotes': [BOOT.quote, { id: 2, text_en: 'Older thought', text_hi: 'पुराना विचार', author_en: 'Kabir', author_hi: 'कबीर' }] });
  const { container } = renderAt('/');
  await screen.findByTestId('latest-published');
  expect(container.textContent).not.toMatch(/Most Read/);
  expect(container.querySelector('.trending-list')).toBeNull();
  const quote = screen.getByTestId('quote-widget');
  expect(quote).toHaveTextContent('Arise, awake');
  expect(quote.closest('aside')).toBeNull();
  expect(screen.getByTestId('latest-published')).toHaveTextContent('Latest Published');
  fireEvent.click(screen.getByText('All thoughts'));
  expect(await screen.findByText(/Older thought/)).toBeInTheDocument();
  expect(screen.getByTestId('quotes-archive')).not.toHaveTextContent('Arise, awake');
  await act(async () => {});
});

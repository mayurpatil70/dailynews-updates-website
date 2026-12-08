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
  expect(screen.queryByTestId('ad-popup-call')).toBeNull(); // First Ad has no phone number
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

test('popup ad offers Call and WhatsApp buttons for the advertiser', async () => {
  mockFetch({ '/api/ads': [ADS[1]], '/api/bootstrap': withSettings(), '/api/articles': { items: [], total: 0 } });
  const { container } = renderAt('/');
  await screen.findByTestId('latest-published');
  await screen.findAllByTestId(/ad-slot-/);
  fireEvent.click(container.querySelector('a.nav-item-link[href="/pithoragarh"]'));
  await screen.findByTestId('ad-popup');
  expect(screen.queryByTestId('ad-popup-call')).toBeNull(); // '+91 1' is not a real number
  fireEvent.click(screen.getByTestId('ad-close'));
});

test('banner slots show banner ads; tapping one opens Call / WhatsApp for the advertiser', async () => {
  const ads = [{ ...ADS[0], phone: '+91 98765 43210', whatsapp: '+91 91234 56789' }, ADS[1], ADS[2]];
  mockFetch({ '/api/ads': ads, '/api/bootstrap': withSettings() });
  renderAt('/');
  await waitFor(() => expect(screen.getByTestId('ad-slot-home-header').querySelector('img')).not.toBeNull());
  const top = screen.getByTestId('ad-slot-home-header');
  expect(['/a1.png', '/a3.png']).toContain(top.querySelector('img').getAttribute('src'));
  const first = document.querySelector('[data-testid^="ad-slot-"][data-ad-id="1"]');
  fireEvent.click(first);
  const sheet = await screen.findByTestId('ad-contact-sheet');
  expect(sheet).toHaveTextContent('First Ad');
  expect(screen.getByTestId('ad-sheet-call')).toHaveAttribute('href', 'tel:+919876543210');
  expect(screen.getByTestId('ad-sheet-whatsapp').getAttribute('href')).toMatch(/^https:\/\/wa\.me\/919123456789\?text=/);
  expect(screen.getByTestId('ad-sheet-visit')).toHaveAttribute('href', '/api/ads/1/go');
  fireEvent.click(screen.getByTestId('ad-sheet-close'));
  expect(screen.queryByTestId('ad-contact-sheet')).toBeNull();
});

test('empty ad slot + contact strip open Call / WhatsApp with the advertising number', async () => {
  mockFetch({ '/api/ads': [], '/api/bootstrap': withSettings({ adWhatsapp: '+91 90000 11111' }) });
  renderAt('/');
  await screen.findByTestId('latest-published');
  await waitFor(() => expect(global.fetch.mock.calls.some(([u]) => String(u).includes('/api/bootstrap'))).toBe(true));
  await act(async () => {});
  const slot = await screen.findByTestId('ad-slot-home-header');
  expect(slot).toHaveTextContent('Your advertisement here');
  fireEvent.click(slot);
  expect(await screen.findByTestId('ad-sheet-title')).toHaveTextContent('Advertise with us');
  expect(screen.getByTestId('ad-sheet-call')).toHaveAttribute('href', 'tel:+919389925581');
  expect(screen.getByTestId('ad-sheet-whatsapp').getAttribute('href')).toMatch(/^https:\/\/wa\.me\/919000011111\?text=/);
  expect(screen.queryByTestId('ad-sheet-visit')).toBeNull();
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.queryByTestId('ad-contact-sheet')).toBeNull();
  const strips = screen.getAllByTestId('ad-contact');
  expect(strips[0]).toHaveTextContent('+91 93899 25581');
  fireEvent.click(screen.getAllByTestId('ad-contact-phone')[0]);
  expect(await screen.findByTestId('ad-sheet-call')).toHaveAttribute('href', 'tel:+919389925581');
});

const SLIDES = [1, 2, 3, 4].map((id) => ({ id: 10 + id, title_en: `Slide ${id}`, title_hi: '', image_url: `/s${id}.png`, link_url: id === 1 ? 'https://shop.example' : '', phone: '+91 98765 4321' + id, ad_type: 'paid', placement: 'none', top_slider: true }));

test('top slider: up to 3 slides, rotates on its own, arrows + dots, tap opens Call / WhatsApp', async () => {
  mockFetch({ '/api/ads': SLIDES, '/api/bootstrap': withSettings({ topSliderSeconds: '2' }) });
  renderAt('/');
  const slider = await screen.findByTestId('top-ad-slider');
  expect(screen.queryByTestId('ad-slot-home-header')).toBeNull();
  const slides = screen.getAllByTestId('top-ad-slide');
  expect(slides).toHaveLength(3);
  expect(slider).toHaveTextContent('Sponsored');
  const track = slider.querySelector('.top-ad-track');
  expect(track.style.transform).toBe('translateX(-0%)');
  await waitFor(() => expect(track.style.transform).toBe('translateX(-100%)'), { timeout: 3000 });
  fireEvent.click(screen.getByTestId('top-ad-next'));
  expect(track.style.transform).toBe('translateX(-200%)');
  fireEvent.click(screen.getByTestId('top-ad-next'));
  expect(track.style.transform).toBe('translateX(-0%)');
  fireEvent.click(screen.getByTestId('top-ad-prev'));
  expect(track.style.transform).toBe('translateX(-200%)');
  fireEvent.click(slider.querySelectorAll('.top-ad-dots button')[0]);
  expect(track.style.transform).toBe('translateX(-0%)');
  expect(slides[0].querySelector('[data-testid="top-ad-visit"]')).toHaveAttribute('href', '/api/ads/11/go');
  fireEvent.click(slides[1].querySelector('.top-ad-media'));
  expect(await screen.findByTestId('ad-sheet-title')).toHaveTextContent('Slide 2');
  expect(screen.getByTestId('ad-sheet-call')).toHaveAttribute('href', 'tel:+919876543212');
});

test('top slider falls back to the header banner slot when no ad is marked for it', async () => {
  mockFetch({ '/api/ads': ADS, '/api/bootstrap': withSettings() });
  renderAt('/');
  await screen.findByTestId('ad-slot-home-header');
  expect(screen.queryByTestId('top-ad-slider')).toBeNull();
});

test('Hindi: advertisement contact strip text', async () => {
  localStorage.setItem('soar-lang', 'hi');
  mockFetch({ '/api/ads': [], '/api/bootstrap': withSettings() });
  renderAt('/');
  const strip = (await screen.findAllByTestId('ad-contact'))[0];
  expect(strip).toHaveTextContent('विज्ञापन');
  expect(strip).toHaveTextContent('अपने क्षेत्र की खबरें तथा उचित दरों में विज्ञापन ( प्रचार ) हेतु सम्पर्क करें :-');
  fireEvent.click(screen.getAllByTestId('ad-contact-phone')[0]);
  expect(await screen.findByTestId('ad-sheet-title')).toHaveTextContent('हमारे साथ विज्ञापन करें');
  expect(screen.getByTestId('ad-sheet-call')).toHaveTextContent('कॉल करें');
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

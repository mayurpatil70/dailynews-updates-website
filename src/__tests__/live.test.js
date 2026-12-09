import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext';
import { LanguageProvider } from '../context/LanguageContext';
import { SiteProvider } from '../context/SiteContext';
import { AppRoutes } from '../App';
import { notifyContentChanged, readCache, writeCache } from '../api/cache';
import { api } from '../api/client';
import { BOOT, HOME, mockFetch } from '../testing/fixtures';

const renderAt = (path = '/') =>
  render(
    <ThemeProvider>
      <LanguageProvider>
        <SiteProvider>
          <MemoryRouter initialEntries={[path]}>
            <AppRoutes />
          </MemoryRouter>
        </SiteProvider>
      </LanguageProvider>
    </ThemeProvider>
  );

beforeEach(() => {
  localStorage.setItem('soar-lang', 'en');
  window.scrollTo = jest.fn();
});

test('repeat visit paints cached cards instantly (no skeleton), then refreshes from the API', async () => {
  writeCache('/api/home', { ...HOME, latest: [{ ...HOME.latest[0], title_en: 'Cached Headline' }] });
  let release;
  const gate = new Promise((r) => (release = r));
  const fetchMock = mockFetch({ '/api/home': () => HOME });
  const plain = fetchMock.getMockImplementation();
  fetchMock.mockImplementation(async (url, opts) => {
    if (String(url) === '/api/home') await gate;
    return plain(url, opts);
  });
  renderAt('/');
  // first paint already has the story, without waiting for the network
  expect(screen.getByTestId('latest-published')).toHaveTextContent('Cached Headline');
  expect(screen.queryByTestId('skeleton-cards')).toBeNull();
  await act(async () => release());
  await waitFor(() => expect(screen.getByTestId('latest-published')).toHaveTextContent('English Headline'));
  expect(readCache('/api/home').latest[0].title_en).toBe('English Headline');
});

test('first visit shows skeleton cards (not a spinner) while the homepage loads', async () => {
  let release;
  const gate = new Promise((r) => (release = r));
  const fetchMock = mockFetch();
  const plain = fetchMock.getMockImplementation();
  fetchMock.mockImplementation(async (url, opts) => {
    if (String(url) === '/api/home') await gate;
    return plain(url, opts);
  });
  renderAt('/');
  expect(await screen.findByTestId('skeleton-cards')).toBeInTheDocument();
  expect(document.querySelector('.spinner-border')).toBeNull();
  await act(async () => release());
  await screen.findByTestId('latest-published');
  expect(screen.queryByTestId('skeleton-cards')).toBeNull();
});

test('uses the request index.html already started (preload) instead of fetching again', async () => {
  const fetchMock = mockFetch();
  window.__SOAR_PRELOAD__ = { '/api/home': Promise.resolve({ ...HOME, latest: [{ ...HOME.latest[0], title_en: 'Preloaded Headline' }] }) };
  renderAt('/');
  await waitFor(() => expect(screen.getByTestId('latest-published')).toHaveTextContent('Preloaded Headline'));
  expect(fetchMock.mock.calls.filter(([u]) => String(u) === '/api/home')).toHaveLength(0);
});

test('admin save → open site re-renders with the new content immediately (no reload)', async () => {
  let siteName = 'Soar Samachar';
  let headline = 'English Headline';
  mockFetch({
    '/api/bootstrap': () => ({ ...BOOT, settings: { ...BOOT.settings, siteNameEn: siteName } }),
    '/api/home': () => ({ ...HOME, latest: [{ ...HOME.latest[0], title_en: headline }] }),
    'PUT /api/admin/settings': () => ({ ok: true }),
  });
  renderAt('/');
  await waitFor(() => expect(screen.getByTestId('latest-published')).toHaveTextContent('English Headline'));

  // The admin changes the site name and a headline, then saves (any admin write broadcasts the change).
  siteName = 'Soar Live';
  headline = 'Edited Headline';
  await act(async () => {
    await api('/api/admin/settings', { method: 'PUT', admin: true, body: {} });
  });
  await waitFor(() => expect(screen.getByTestId('latest-published')).toHaveTextContent('Edited Headline'));
  await waitFor(() => expect(document.querySelector('.brand-name')).toHaveTextContent('Soar Live'));
});

test('a change broadcast from another tab also refreshes this tab', async () => {
  let headline = 'English Headline';
  mockFetch({ '/api/home': () => ({ ...HOME, latest: [{ ...HOME.latest[0], title_en: headline }] }) });
  renderAt('/');
  await waitFor(() => expect(screen.getByTestId('latest-published')).toHaveTextContent('English Headline'));
  headline = 'From Admin Tab';
  await act(async () => notifyContentChanged());
  await waitFor(() => expect(screen.getByTestId('latest-published')).toHaveTextContent('From Admin Tab'));
});

test('menu items and section titles renamed by the admin replace the built-in text', async () => {
  mockFetch({
    '/api/bootstrap': {
      ...BOOT,
      settings: { ...BOOT.settings, labels: { nav_home: { hi: 'मुखपृष्ठ', en: 'Front Page' }, latestPublished: { hi: 'अभी अभी', en: 'Just In' } } },
    },
  });
  renderAt('/');
  await waitFor(() => expect(screen.getByTestId('latest-published')).toHaveTextContent('Just In'));
  expect(screen.getAllByText('Front Page').length).toBeGreaterThan(0);
});

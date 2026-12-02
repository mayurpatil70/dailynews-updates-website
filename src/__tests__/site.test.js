import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext';
import { LanguageProvider } from '../context/LanguageContext';
import { SiteProvider } from '../context/SiteContext';
import { AppRoutes } from '../App';
import { mockFetch } from '../testing/fixtures';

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
  localStorage.clear();
  localStorage.setItem('soar-lang', 'en');
  mockFetch();
  window.scrollTo = jest.fn();
});

test('homepage defaults to Hindi on first visit', async () => {
  localStorage.clear();
  renderAt('/');
  await screen.findByTestId('hero-main');
  expect(document.documentElement.lang).toBe('hi');
  expect(screen.getByTestId('language-toggle')).toHaveAttribute('aria-checked', 'true');
  expect(screen.getByTestId('breaking-ticker')).toHaveTextContent('ब्रेकिंग न्यूज़');
  expect(screen.getByTestId('hero-main')).toHaveTextContent('हिंदी शीर्षक');
  expect(screen.getByTestId('hero-main')).toHaveTextContent('सोर समाचार डेस्क');
});

test('English view uses "Breaking News" (no News Buzz, no floating bar)', async () => {
  const { container } = renderAt('/');
  await screen.findByTestId('hero-main');
  expect(screen.getByTestId('breaking-ticker')).toHaveTextContent('Breaking News');
  expect(within(screen.getByTestId('topbar')).getByText('Breaking News')).toBeInTheDocument();
  expect(container.textContent).not.toMatch(/News Buzz|BUZZ/);
  expect(container.querySelector('.floating-breaking-bar')).toBeNull();
});

test('hero headline is not placed inside the image link', async () => {
  renderAt('/');
  const hero = await screen.findByTestId('hero-main');
  const imgLink = hero.querySelector('.hero-main-img');
  expect(imgLink).not.toHaveTextContent('English Headline');
  expect(hero.querySelector('.hero-main-body')).toHaveTextContent('English Headline');
  expect(hero).toHaveTextContent('Soar Samachar Desk');
});

test('Facebook and YouTube logos link to the channels; video card opens YouTube', async () => {
  renderAt('/');
  expect(await screen.findByTestId('facebook-link')).toHaveAttribute('href', 'https://www.facebook.com/share/1AV4tkUGCB/');
  expect(screen.getByTestId('youtube-link').getAttribute('href')).toContain('youtube.com/@SoarSamachar');
  const card = await screen.findByTestId('video-card');
  expect(card).toHaveAttribute('href', 'https://www.youtube.com/watch?v=jNQXAC9IVRw');
  expect(card.querySelector('img')).toHaveAttribute('src', 'https://i.ytimg.com/vi/jNQXAC9IVRw/hqdefault.jpg');
});

test('language toggle switches the whole UI to Hindi, including the byline', async () => {
  renderAt('/');
  await screen.findByTestId('hero-main');
  fireEvent.click(screen.getByTestId('language-toggle'));
  expect(document.documentElement.lang).toBe('hi');
  expect(screen.getByTestId('breaking-ticker')).toHaveTextContent('ब्रेकिंग न्यूज़');
  expect(screen.getByTestId('hero-main')).toHaveTextContent('हिंदी शीर्षक');
  expect(screen.getByTestId('hero-main')).toHaveTextContent('सोर समाचार डेस्क');
  expect(localStorage.getItem('soar-lang')).toBe('hi');
});

test('Uttarakhand menu lists the 12 districts (without Pithoragarh)', async () => {
  const { container } = renderAt('/');
  await screen.findByTestId('hero-main');
  fireEvent.click(container.querySelectorAll('.nav-dd-caret')[0]);
  const links = container.querySelectorAll('.nav-dd-grid a');
  expect(links).toHaveLength(12);
  expect([...links].map((a) => a.textContent)).not.toContain('Pithoragarh');
});

test('Soar Special section lists the four shows', async () => {
  renderAt('/');
  await screen.findByTestId('hero-main');
  expect(screen.getAllByTestId('show-card')).toHaveLength(4);
  expect(screen.getByTestId('episode-card').querySelector('a.video-thumb')).toHaveAttribute('href', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
});

test('unknown routes show a 404 page', async () => {
  renderAt('/does-not-exist');
  expect(await screen.findByText('404')).toBeInTheDocument();
});

test('/admin shows the login form', async () => {
  renderAt('/admin');
  expect(await screen.findByTestId('admin-login')).toBeInTheDocument();
});

test('admin login posts credentials and shows dashboard', async () => {
  mockFetch({
    'POST /api/admin/login': (opts) => {
      const b = JSON.parse(opts.body);
      return b.username === 'soarsamachar' && b.password === 'Soarsamacharbypiyush2003'
        ? { token: 'a.b', username: b.username, role: 'superadmin' }
        : { __status: 401, error: 'Invalid username or password' };
    },
    '/api/admin/stats': { articles: { total: 1, published: 1, views: 1 }, breaking: { total: 0, active: 0 }, episodes: { total: 0 }, videos: { total: 0 }, quotes: { total: 0 }, donors: { total: 0, pending: 0, approved: 0 }, media: { total: 0, bytes: 0 }, byCategory: [], byDistrict: [] },
  });
  renderAt('/admin');
  await screen.findByTestId('admin-login');
  fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'badal123' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'badal123' } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Invalid username or password');
  fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'soarsamachar' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Soarsamacharbypiyush2003' } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  expect(await screen.findByTestId('admin-dashboard')).toBeInTheDocument();
  await waitFor(() => expect(screen.getByText('News articles')).toBeInTheDocument());
});

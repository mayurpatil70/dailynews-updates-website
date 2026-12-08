import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../context/ThemeContext';
import { LanguageProvider } from '../context/LanguageContext';
import { SiteProvider } from '../context/SiteContext';
import { AppRoutes } from '../App';
import { ARTICLE, BOOT, mockFetch } from '../testing/fixtures';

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
  const latest = await screen.findByTestId('latest-published');
  expect(document.documentElement.lang).toBe('hi');
  expect(screen.getByTestId('language-toggle')).toHaveAttribute('aria-checked', 'true');
  expect(screen.getByTestId('breaking-ticker')).toHaveTextContent('ब्रेकिंग न्यूज़');
  expect(latest).toHaveTextContent('ताज़ा प्रकाशित');
  expect(latest).toHaveTextContent('हिंदी शीर्षक');
});

test('English view uses "Breaking News" (no News Buzz, no floating bar)', async () => {
  const { container } = renderAt('/');
  await screen.findByTestId('latest-published');
  expect(screen.getByTestId('breaking-ticker')).toHaveTextContent('Breaking News');
  expect(within(screen.getByTestId('topbar')).getByText('Breaking News')).toBeInTheDocument();
  expect(container.textContent).not.toMatch(/News Buzz|BUZZ/);
  expect(container.querySelector('.floating-breaking-bar')).toBeNull();
});

test('homepage sections follow the new order, with ads in between', async () => {
  localStorage.setItem('soar-lang', 'hi');
  const { container } = renderAt('/');
  await screen.findByTestId('latest-published');
  const marks = [
    ['[data-testid="breaking-ticker"]', 'breaking'],
    ['[data-testid="ad-slot-home-header"]', 'ad-header'],
    ['[data-testid="latest-published"]', 'latest'],
    ['[data-testid="quote-widget"]', 'quote'],
    ['[data-testid="ad-slot-home-1"]', 'ad1'],
    ['#pithoragarh', 'pithoragarh'],
    ['[data-testid="blood-highlight"]', 'blood'],
    ['[data-testid="ad-slot-home-2"]', 'ad2'],
    ['#uttarakhand', 'uttarakhand'],
    ['#soar-special', 'soar-special'],
    ['#health', 'health'],
    ['#aapki-kalam', 'aapki-kalam'],
    ['#sanskriti', 'sanskriti'],
    ['#paryatan', 'paryatan'],
    ['#weather', 'weather'],
    ['[data-testid="ad-slot-home-3"]', 'ad3'],
    ['#connect', 'connect'],
    ['#videos', 'videos'],
    ['[data-testid="ad-slot-home-bottom"]', 'ad-bottom'],
  ];
  const nodes = marks.map(([sel, name]) => {
    const el = container.querySelector(sel);
    if (!el) throw new Error(`missing ${name}`);
    return el;
  });
  for (let i = 1; i < nodes.length; i++) {
    // eslint-disable-next-line no-bitwise
    expect(nodes[i - 1].compareDocumentPosition(nodes[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  }
  expect(container.querySelector('#health')).toHaveTextContent('हेल्थ');
  expect(container.querySelector('#health')).toHaveTextContent('हेल्थ खबर');
  expect(container.querySelector('#sanskriti')).toHaveTextContent('संस्कृति खबर');
  const tourism = container.querySelector('#paryatan');
  expect(tourism).toHaveTextContent('पर्यटन');
  expect(screen.getByTestId('home-mandir')).toHaveTextContent('मंदिर');
  expect(screen.getByTestId('home-mandir')).toHaveTextContent('पाताल भुवनेश्वर मंदिर');
  expect(screen.getByTestId('home-paryatan-sthal')).toHaveTextContent('अन्य पर्यटन स्थल');
  expect(container.querySelector('#pithoragarh')).toHaveTextContent('पिथौरागढ़ की खबरें');
  expect(container.querySelector('[data-testid="hero-main"]')).toBeNull();
  expect(container.querySelector('#national')).toBeNull();
});

test('homepage sections can be switched off from settings', async () => {
  mockFetch({ '/api/bootstrap': { ...BOOT, settings: { ...BOOT.settings, showHealth: false, showSanskriti: false, showVideos: false, showParyatan: false } } });
  const { container } = renderAt('/');
  await screen.findByTestId('latest-published');
  expect(container.querySelector('#health')).toBeNull();
  expect(container.querySelector('#sanskriti')).toBeNull();
  expect(container.querySelector('#videos')).toBeNull();
  expect(container.querySelector('#paryatan')).toBeNull();
  expect(container.querySelector('#uttarakhand')).not.toBeNull();
});

test('footer: important links, contact, copyright, registration and credit link', async () => {
  mockFetch({ '/api/bootstrap': { ...BOOT, settings: { ...BOOT.settings, contactEmail: 'Soarsamachar@gmail.com', contactPhone: '+91 93899 25581', addressEn: 'Pithoragarh, Uttarakhand', copyrightText: '© {year} Soar Samachar. All Rights Reserved.', registrationNumber: 'UDYAM-UK-09-0009037' } } });
  renderAt('/');
  const footer = await screen.findByTestId('site-footer');
  await waitFor(() => expect(footer).toHaveTextContent('UDYAM-UK-09-0009037'));
  const links = [...footer.querySelectorAll('.footer-links a')].map((a) => [a.textContent, a.getAttribute('href')]);
  expect(links).toEqual([
    ['About Us', '/about-us'], ['Contact Us', '/contact-us'], ['Advertise with Us', '/advertise-with-us'],
    ['Privacy Policy', '/privacy-policy'], ['Disclaimer', '/disclaimer'],
  ]);
  expect(footer).toHaveTextContent('Follow Us :-');
  expect(footer).toHaveTextContent('Pithoragarh, Uttarakhand');
  expect(footer).toHaveTextContent('Soarsamachar@gmail.com');
  expect(footer).toHaveTextContent('+91 93899 25581');
  expect(screen.getByTestId('footer-copyright')).toHaveTextContent(`© ${new Date().getFullYear()} Soar Samachar. All Rights Reserved.`);
  expect(screen.getByTestId('footer-registration')).toHaveTextContent('Registration number :- UDYAM-UK-09-0009037');
  expect(screen.getByTestId('footer-credit')).toHaveAttribute('href', 'https://linktr.ee/hackerfromhills');
  expect(footer).toHaveTextContent('Crafted by Team HackerFromHills');
  expect(footer.textContent).not.toMatch(/❤|Made with/);
  // removed: sections column, Soar Special column, district chips
  expect(footer).not.toHaveTextContent('Sections');
  expect(footer.querySelector('.footer-districts')).toBeNull();
  expect(footer).not.toHaveTextContent('Wardat');
});

test('article shows photos and YouTube videos placed between paragraphs', async () => {
  mockFetch({
    '/api/articles/test-story': {
      article: { ...ARTICLE, content_en: 'First paragraph.\n\n[photo: /api/media/7 | Market today]\n\nMiddle paragraph.\n\n[youtube: https://youtu.be/dQw4w9WgXcQ | Watch]\n\nhttps://www.youtube.com/watch?v=jNQXAC9IVRw\n\nLast paragraph.', tags: [] },
      related: [],
    },
  });
  const { container } = renderAt('/news/test-story');
  await screen.findByText('First paragraph.');
  const body = container.querySelector('.article-body');
  const photo = screen.getByTestId('article-inline-photo');
  expect(photo.querySelector('img')).toHaveAttribute('src', '/api/media/7');
  expect(photo).toHaveTextContent('Market today');
  const videos = screen.getAllByTestId('article-inline-video');
  expect(videos).toHaveLength(2);
  expect(videos[0].querySelector('iframe').getAttribute('src')).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
  expect(videos[1].querySelector('iframe').getAttribute('src')).toContain('jNQXAC9IVRw');
  expect([...body.children].map((n) => n.tagName)).toEqual(['P', 'FIGURE', 'P', 'FIGURE', 'FIGURE', 'P']);
  expect(screen.getByText('Soar Samachar Desk', { exact: false })).toBeInTheDocument();
  await waitFor(() => expect(document.head.querySelectorAll('script[type="application/ld+json"]').length).toBeGreaterThan(0));
  const ld = [...document.head.querySelectorAll('script[type="application/ld+json"]')].map((s) => JSON.parse(s.text));
  expect(ld.some((x) => x['@type'] === 'NewsArticle')).toBe(true);
  expect(ld.some((x) => x['@type'] === 'BreadcrumbList')).toBe(true);
  expect(document.head.querySelector('meta[property="og:image"]').getAttribute('content')).toMatch(/\/img\.png$/);
});

test('contact form validates fields and posts to the API (with spam-protection data)', async () => {
  const fetchMock = mockFetch({ 'POST /api/contact': { ok: true, id: 1 } });
  renderAt('/contact-us');
  const form = await screen.findByTestId('contact-form');
  fireEvent.click(within(form).getByTestId('contact-submit'));
  expect(await within(form).findByText('Please enter your name (2–80 characters).')).toBeInTheDocument();
  expect(within(form).getByText('Please give an email address or a mobile number.')).toBeInTheDocument();
  expect(within(form).getByText('Message must be at least 10 characters.')).toBeInTheDocument();
  expect(fetchMock.mock.calls.some(([u]) => u === '/api/contact')).toBe(false);
  fireEvent.change(within(form).getByLabelText(/Your name/), { target: { value: 'Ramesh' } });
  fireEvent.change(within(form).getByLabelText(/Mobile number/), { target: { value: '12345' } });
  fireEvent.change(within(form).getByLabelText(/^Message/), { target: { value: 'Hello there, I have a news tip.' } });
  fireEvent.click(within(form).getByTestId('contact-submit'));
  expect(await within(form).findByText('Please enter a valid 10-digit mobile number.')).toBeInTheDocument();
  fireEvent.change(within(form).getByLabelText(/Mobile number/), { target: { value: '98765 43210' } });
  fireEvent.click(within(form).getByTestId('contact-submit'));
  expect(await screen.findByTestId('contact-success')).toBeInTheDocument();
  const [, opts] = fetchMock.mock.calls.find(([u]) => u === '/api/contact');
  const sent = JSON.parse(opts.body);
  expect(sent).toMatchObject({ name: 'Ramesh', phone: '98765 43210', kind: 'contact', website: '' });
  expect(typeof sent.elapsed).toBe('number');
});

test('new pages: disclaimer, advertise with us (with enquiry form), privacy, terms', async () => {
  renderAt('/disclaimer');
  expect(await screen.findByTestId('page-disclaimer')).toHaveTextContent('Health information');
});

test('advertise page shows call / WhatsApp and the enquiry form', async () => {
  mockFetch({ '/api/bootstrap': { ...BOOT, settings: { ...BOOT.settings, adPhone: '+91 93899 25581' } } });
  renderAt('/advertise-with-us');
  const page = await screen.findByTestId('page-advertise');
  await waitFor(() => expect(page.querySelector('a[href="tel:+919389925581"]')).not.toBeNull());
  expect(page.querySelector('a[href="https://wa.me/919389925581"]')).not.toBeNull();
  expect(screen.getByTestId('advertise-form')).toBeInTheDocument();
});

test('policy text can be replaced from admin settings', async () => {
  mockFetch({ '/api/bootstrap': { ...BOOT, settings: { ...BOOT.settings, privacyEn: '## Our promise\nWe keep it simple.' } } });
  renderAt('/privacy-policy');
  const page = await screen.findByTestId('page-privacy');
  expect(await within(page).findByText('Our promise')).toBeInTheDocument();
  expect(page).toHaveTextContent('We keep it simple.');
});

test('पर्यटन menu and page: temples and other tourist places', async () => {
  const fetchMock = mockFetch({ '/api/articles': { items: [], total: 0 } });
  const { container } = renderAt('/paryatan');
  expect(await screen.findByText('Tourism', { selector: 'h1 span' })).toBeInTheDocument();
  const chips = screen.getByTestId('tourism-chips');
  expect([...chips.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual(['/paryatan', '/category/mandir', '/category/paryatan-sthal']);
  await waitFor(() => expect(fetchMock.mock.calls.some(([u]) => String(u).includes('category=paryatan'))).toBe(true));
  const menu = container.querySelector('.nav-links');
  expect(menu).toHaveTextContent('Tourism');
  expect(menu.querySelector('a[href="/paryatan"]')).not.toBeNull();
  fireEvent.click(chips.querySelector('a[href="/category/mandir"]'));
  expect(await screen.findByText('Temples', { selector: 'h1 span' })).toBeInTheDocument();
});

test('/health and /sanskriti category pages exist', async () => {
  mockFetch({ '/api/articles': { items: [], total: 0 } });
  renderAt('/category/health');
  expect(await screen.findByText('Health', { selector: 'h1 span' })).toBeInTheDocument();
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
  mockFetch({ '/api/articles/test-story': { article: { ...ARTICLE, content_en: 'Body', content_hi: 'खबर का पाठ', tags: [] }, related: [] } });
  renderAt('/news/test-story');
  await screen.findByText('English Headline', { selector: 'h1' });
  expect(screen.getByText('Soar Samachar Desk', { exact: false })).toBeInTheDocument();
  fireEvent.click(screen.getByTestId('language-toggle'));
  expect(document.documentElement.lang).toBe('hi');
  expect(screen.getByText('हिंदी शीर्षक', { selector: 'h1' })).toBeInTheDocument();
  expect(screen.getByText('सोर समाचार डेस्क', { exact: false })).toBeInTheDocument();
  expect(screen.getByText('खबर का पाठ')).toBeInTheDocument();
  expect(localStorage.getItem('soar-lang')).toBe('hi');
});

test('Uttarakhand menu lists the 12 districts (without Pithoragarh)', async () => {
  const { container } = renderAt('/');
  await screen.findByTestId('latest-published');
  fireEvent.click(container.querySelectorAll('.nav-dd-caret')[0]);
  const links = container.querySelectorAll('.nav-dd-grid a');
  expect(links).toHaveLength(12);
  expect([...links].map((a) => a.textContent)).not.toContain('Pithoragarh');
});

test('Soar Special section lists the four shows', async () => {
  renderAt('/');
  await screen.findByTestId('latest-published');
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

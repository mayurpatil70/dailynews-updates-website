import { parseYouTubeId, subscribeUrl, youtubeThumb } from '../utils/youtube';
import { authorName, pick } from '../utils/format';
import { validateImageFile } from '../utils/image';

test('parseYouTubeId', () => {
  expect(parseYouTubeId('https://youtu.be/dQw4w9WgXcQ?si=1')).toBe('dQw4w9WgXcQ');
  expect(parseYouTubeId('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
  expect(parseYouTubeId('https://example.com/watch?v=dQw4w9WgXcQ')).toBe('');
  expect(youtubeThumb('abc')).toBe('https://i.ytimg.com/vi/abc/hqdefault.jpg');
  expect(subscribeUrl('https://www.youtube.com/@SoarSamachar')).toContain('sub_confirmation=1');
});

test('pick + authorName fall back sensibly', () => {
  expect(pick({ title_hi: 'हि', title_en: '' }, 'title', 'en')).toBe('हि');
  expect(authorName({}, 'hi')).toBe('सोर समाचार डेस्क');
  expect(authorName({}, 'en')).toBe('Soar Samachar Desk');
});

test('only image files are accepted for upload', () => {
  expect(validateImageFile({ type: 'image/png', size: 100 })).toBe('');
  expect(validateImageFile({ type: 'video/mp4', size: 100 })).toMatch(/Only image/);
  expect(validateImageFile({ type: 'image/svg+xml', size: 100 })).toMatch(/Only image/);
});

describe('article media blocks', () => {
  const { parseBlocks, photoMarker, youtubeMarker } = require('../utils/content');
  test('photos, YouTube markers and bare YouTube links become media blocks', () => {
    const text = ['Intro', photoMarker('/api/media/3', 'Caption'), youtubeMarker('https://youtu.be/dQw4w9WgXcQ'), 'https://www.youtube.com/watch?v=jNQXAC9IVRw', '[photo: javascript:alert(1)]', 'End https://example.com'].join('\n\n');
    expect(parseBlocks(text)).toEqual([
      { type: 'p', text: 'Intro' },
      { type: 'image', src: '/api/media/3', caption: 'Caption' },
      { type: 'youtube', id: 'dQw4w9WgXcQ', caption: '' },
      { type: 'youtube', id: 'jNQXAC9IVRw', caption: '' },
      { type: 'invalid', raw: '[photo: javascript:alert(1)]' },
      { type: 'p', text: 'End https://example.com' },
    ]);
  });
});

describe('low-performance mode', () => {
  const perf = require('../utils/perf');
  test('device hints: save-data, low memory, 2 cores, reduced motion', () => {
    expect(perf.hintsSayLow({ connection: { saveData: true } }, {})).toBe('save-data');
    expect(perf.hintsSayLow({ deviceMemory: 2 }, {})).toBe('memory');
    expect(perf.hintsSayLow({ hardwareConcurrency: 2 }, {})).toBe('cpu');
    expect(perf.hintsSayLow({}, { matchMedia: () => ({ matches: true }) })).toBe('reduced-motion');
    expect(perf.hintsSayLow({ deviceMemory: 8, hardwareConcurrency: 8 }, { matchMedia: () => ({ matches: false }) })).toBe('');
  });
  test('markLowPerf adds html.low-perf, remembers it for the session and notifies listeners', () => {
    const seen = [];
    const off = perf.onLowPerf((v) => seen.push(v));
    perf.markLowPerf('fps');
    expect(document.documentElement.classList.contains('low-perf')).toBe(true);
    expect(sessionStorage.getItem('soar-low-perf')).toBe('fps');
    expect(perf.isLowPerf()).toBe(true);
    expect(seen).toEqual([true]);
    off();
  });
});

describe('analytics', () => {
  const { firstVisitToday } = require('../utils/analytics');
  test('counts a browser as a new visitor once per day', () => {
    const store = new Map();
    const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
    expect(firstVisitToday(storage, '2026-12-08')).toBe(true);
    expect(firstVisitToday(storage, '2026-12-08')).toBe(false);
    expect(firstVisitToday(storage, '2026-12-09')).toBe(true);
  });
});

describe('contact form validation', () => {
  const { validateContact } = require('../components/ContactForm');
  const base = { name: 'Ramesh', email: '', phone: '9876543210', subject: '', message: 'A long enough message' };
  test('accepts phone-only or email-only, rejects bad input', () => {
    expect(validateContact(base)).toEqual({});
    expect(validateContact({ ...base, phone: '', email: 'a@b.in' })).toEqual({});
    expect(validateContact({ ...base, phone: '', email: '' })).toEqual({ email: 'errEmailOrPhone' });
    expect(validateContact({ ...base, phone: '12345', name: 'R', message: 'hi' })).toEqual({ phone: 'errPhoneInvalid', name: 'errNameRequired', message: 'errMessageShort' });
    expect(validateContact({ ...base, phone: '+91 98765-43210' })).toEqual({});
  });
});

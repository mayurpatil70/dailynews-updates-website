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

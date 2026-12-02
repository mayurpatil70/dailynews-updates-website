/** Extract an 11-character YouTube id from any common link format. Mirrors server/util.js. */
export function parseYouTubeId(input) {
  if (!input) return '';
  const s = String(input).trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
  } catch (e) {
    return '';
  }
  const host = url.hostname.replace(/^www\.|^m\.|^music\./, '');
  let id = '';
  if (host === 'youtu.be') id = url.pathname.split('/')[1] || '';
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (url.searchParams.get('v')) id = url.searchParams.get('v');
    else {
      const m = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?#]+)/);
      if (m) id = m[1];
    }
  }
  return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : '';
}

export const youtubeThumb = (id, quality = 'hqdefault') => (id ? `https://i.ytimg.com/vi/${id}/${quality}.jpg` : '');
export const youtubeWatch = (id) => `https://www.youtube.com/watch?v=${id}`;
export const youtubeEmbed = (id) => `https://www.youtube-nocookie.com/embed/${id}?rel=0`;

/** Turn a channel URL into a "subscribe" URL. */
export function subscribeUrl(channelUrl) {
  if (!channelUrl) return 'https://www.youtube.com';
  try {
    const u = new URL(channelUrl);
    if (/youtube\.com$/.test(u.hostname.replace(/^www\./, '')) && !u.searchParams.has('sub_confirmation')) {
      u.searchParams.set('sub_confirmation', '1');
    }
    return u.toString();
  } catch (e) {
    return channelUrl;
  }
}

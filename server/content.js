// Article body format shared by the API, the bot pre-renderer and (mirrored) the React app.
// Paragraphs are separated by a blank line. A paragraph that is exactly one of these is a media block:
//   [photo: /api/media/12 | optional caption]      (an uploaded photo; https:// links also accepted)
//   [youtube: https://youtu.be/VIDEOID | optional caption]
//   a bare YouTube link on its own line             (embedded as a video)
const { parseYouTubeId } = require('./util');

const MARKER = /^\[(photo|image|youtube|video)\s*:\s*([^\]|]+?)\s*(?:\|\s*([^\]]*?)\s*)?\]$/i;
const IMAGE_SRC = /^(\/api\/media\/\d+|https:\/\/[^\s"'<>]+)$/;

function paragraphs(text) {
  return String(text || '')
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/** → [{ type: 'p', text } | { type: 'image', src, caption } | { type: 'youtube', id, caption } | { type: 'invalid', raw }] */
function parseBlocks(text) {
  return paragraphs(text).map((p) => {
    const m = MARKER.exec(p);
    if (m) {
      const kind = m[1].toLowerCase();
      const value = m[2].trim();
      const caption = (m[3] || '').trim();
      if (kind === 'photo' || kind === 'image') {
        return IMAGE_SRC.test(value) ? { type: 'image', src: value, caption } : { type: 'invalid', raw: p };
      }
      const id = parseYouTubeId(value);
      return id ? { type: 'youtube', id, caption } : { type: 'invalid', raw: p };
    }
    if (/^https?:\/\/\S+$/.test(p)) {
      const id = parseYouTubeId(p);
      if (id) return { type: 'youtube', id, caption: '' };
    }
    return { type: 'p', text: p };
  });
}

/** Throws a readable message for the first broken media line, else returns null. */
function mediaError(text) {
  const bad = parseBlocks(text).find((b) => b.type === 'invalid');
  if (!bad) return null;
  return `This media line is not valid: “${bad.raw.slice(0, 80)}”. Use [photo: uploaded image] or [youtube: video link].`;
}

/** Plain text of an article body (media lines removed) — for meta descriptions and AI crawlers. */
function plainText(text) {
  return parseBlocks(text).filter((b) => b.type === 'p').map((b) => b.text).join('\n\n');
}

module.exports = { parseBlocks, mediaError, plainText, paragraphs };

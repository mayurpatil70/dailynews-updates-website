// Article body format (mirrors server/content.js). Paragraphs are separated by a blank line; a paragraph that is
// exactly "[photo: /api/media/12 | caption]", "[youtube: link | caption]" or a bare YouTube link is a media block.
import { parseYouTubeId } from './youtube';

const MARKER = /^\[(photo|image|youtube|video)\s*:\s*([^\]|]+?)\s*(?:\|\s*([^\]]*?)\s*)?\]$/i;
const IMAGE_SRC = /^(\/api\/media\/\d+|https:\/\/[^\s"'<>]+)$/;

export function parseBlocks(text) {
  return String(text || '')
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      const m = MARKER.exec(p);
      if (m) {
        const kind = m[1].toLowerCase();
        const value = m[2].trim();
        const caption = (m[3] || '').trim();
        if (kind === 'photo' || kind === 'image') return IMAGE_SRC.test(value) ? { type: 'image', src: value, caption } : { type: 'invalid', raw: p };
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

export const photoMarker = (src, caption = '') => `[photo: ${src}${caption ? ` | ${caption}` : ''}]`;
export const youtubeMarker = (url, caption = '') => `[youtube: ${url}${caption ? ` | ${caption}` : ''}]`;

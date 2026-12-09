// Client-side image validation + compression before upload (keeps uploads small and fast).
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
export const MAX_SOURCE_BYTES = 15 * 1024 * 1024;

const readAsDataUrl = (blob) =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(new Error('Could not read file'));
    r.readAsDataURL(blob);
  });

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('This file is not a valid image'));
    img.src = src;
  });

export function validateImageFile(file) {
  if (!file) return 'No file selected';
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) return 'Only image files (JPG, PNG, WEBP, GIF) are allowed';
  if (file.size > MAX_SOURCE_BYTES) return 'Image is too large (max 15 MB)';
  return '';
}

/** Returns a data URL ready for /api/admin/upload. Resizes to maxDim and re-encodes as JPEG/WEBP. */
export async function compressImage(file, { maxDim = 1600, quality = 0.82 } = {}) {
  const err = validateImageFile(file);
  if (err) throw new Error(err);
  const original = await readAsDataUrl(file);
  // Keep GIFs (animation) and already-small files untouched.
  if (file.type === 'image/gif' || file.size < 250 * 1024) return original;
  const img = await loadImage(original);
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.round(img.width * scale);
  const h = Math.round(img.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (file.type !== 'image/png') {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, h);
  }
  ctx.drawImage(img, 0, 0, w, h);
  const type = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
  const out = canvas.toDataURL(type, quality);
  return out.length < original.length ? out : original;
}

/** Logo for small header / footer spots: the built-in logo has a 7 KB 128px WebP copy; a custom upload is used as is. */
export const smallLogo = (url) => (!url || url === '/logo.png' ? '/logo-128.webp' : url);

// Admin authentication: HMAC-signed bearer tokens + scrypt password hashes.
const crypto = require('crypto');

const DEFAULT_USERNAME = process.env.ADMIN_USERNAME || 'soarsamachar';
const DEFAULT_PASSWORD = process.env.ADMIN_PASSWORD || 'Soarsamacharbypiyush2003';
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

function secret() {
  if (process.env.ADMIN_SECRET) return process.env.ADMIN_SECRET;
  // Derive a server-only secret from the DB URL so tokens can't be forged without server access.
  return crypto.createHash('sha256').update(`soar-admin:${process.env.DATABASE_URL || 'local'}`).digest('hex');
}

const b64 = (s) => Buffer.from(s).toString('base64url');

function sign(payload) {
  const body = b64(JSON.stringify(payload));
  const mac = crypto.createHmac('sha256', secret()).update(body).digest('base64url');
  return `${body}.${mac}`;
}

/** Short fingerprint of the stored credentials: changing the password (or resetting it) invalidates older tokens. */
function credentialVersion(stored) {
  const src = stored && stored.hash ? `${stored.username}:${stored.salt}:${stored.hash}` : `default:${DEFAULT_USERNAME}:${DEFAULT_PASSWORD}`;
  return crypto.createHash('sha256').update(src).digest('base64url').slice(0, 16);
}

function issueToken(username, stored) {
  return sign({ u: username, role: 'superadmin', cv: credentialVersion(stored), exp: Date.now() + TOKEN_TTL_MS });
}

/** True when the panel still uses the published default password (no env override, never changed). */
function usingDefaultPassword(stored) {
  if (process.env.ADMIN_RESET_CREDENTIALS === '1') stored = null;
  return !(stored && stored.username) && !process.env.ADMIN_PASSWORD;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [body, mac] = token.split('.');
  const expected = crypto.createHmac('sha256', secret()).update(body).digest('base64url');
  const a = Buffer.from(mac || '');
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch (e) {
    return null;
  }
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPassword(password, stored) {
  if (!stored || !stored.salt || !stored.hash) return false;
  const { hash } = hashPassword(password, stored.salt);
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(stored.hash, 'hex'));
}

function safeEqual(a, b) {
  const x = crypto.createHash('sha256').update(String(a)).digest();
  const y = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}

/** stored = settings.admin_credentials ({username, salt, hash}) or undefined → env/default creds */
function checkCredentials(username, password, stored) {
  // Emergency recovery: ADMIN_RESET_CREDENTIALS=1 ignores any password saved from the admin panel.
  if (process.env.ADMIN_RESET_CREDENTIALS === '1') stored = null;
  if (stored && stored.username) {
    return safeEqual(username, stored.username) && verifyPassword(password, stored);
  }
  return safeEqual(username, DEFAULT_USERNAME) && safeEqual(password, DEFAULT_PASSWORD);
}

module.exports = { issueToken, verifyToken, hashPassword, checkCredentials, credentialVersion, usingDefaultPassword, DEFAULT_USERNAME };


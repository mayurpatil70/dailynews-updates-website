// Local development / self-hosting server.
//   npm run server   → API on http://localhost:5000 (CRA dev server proxies /api here)
//   npm run build && npm run server → also serves the production build
const path = require('path');
const fs = require('fs');

// Minimal .env loader (.env.local takes precedence over .env); never overrides real env vars.
for (const file of ['.env.local', '.env']) {
  const p = path.join(__dirname, file);
  if (!fs.existsSync(p)) continue;
  for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}

const express = require('express');
const { handler } = require('./server/router');
const { isBot } = require('./server/seo');

function createApp() {
  const app = express();
  app.disable('x-powered-by');
  if (process.env.TRUST_PROXY === '1') app.set('trust proxy', true);
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Content-Security-Policy', "frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'");
    next();
  });
  app.use(express.json({ limit: '8mb' }));
  app.use('/api', (req, res) => handler(req, res));
  for (const file of ['/sitemap.xml', '/news-sitemap.xml', '/robots.txt', '/llms.txt']) app.get(file, (req, res) => handler(req, res));

  // Link-preview bots (WhatsApp, Facebook, X…) and AI crawlers get a server-rendered page with the cover image.
  app.get(/^\/(?!api\/|static\/|.*\.[a-z0-9]+$).*/i, (req, res, next) => {
    if (!isBot(req.headers['user-agent'])) return next();
    req.url = `/api/og?path=${encodeURIComponent(req.path)}`;
    req.originalUrl = req.url;
    return handler(req, res);
  });

  const buildDir = path.join(__dirname, 'build');
  if (fs.existsSync(buildDir)) {
    app.use(express.static(buildDir, { index: false, maxAge: '1h' }));
    app.get(/.*/, (req, res) => res.sendFile(path.join(buildDir, 'index.html')));
  }
  return app;
}

if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  createApp().listen(PORT, () => {
    console.log(`Soar Samachar server running at http://localhost:${PORT}`);
    if (!process.env.DATABASE_URL) console.warn('WARNING: DATABASE_URL is not set — API calls will fail.');
  });
}

module.exports = { createApp };

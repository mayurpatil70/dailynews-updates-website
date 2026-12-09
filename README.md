# Soar Samachar (सोर समाचार) — News Portal + Admin CMS

> **खबर वही - जो हो सही** · Pithoragarh, Uttarakhand

React (CRA) frontend + a single serverless API (`/api`) backed by **Neon Postgres**. Deployed on Vercel.
The whole site is bilingual (**Hindi default**, switch to English with the EN / हिं toggle in the red navbar; the choice is remembered).

## Features
- **Menu:** Home · National (राष्ट्रीय) · Uttarakhand (12-district dropdown, each district has its own page) · Pithoragarh · Your Pen (आपकी कलम) · Explainer · Soar Special (The Social Desk, Wardat, Siyasatnama, Dewal).
- **Homepage:** Breaking News strip + ticker (admin-managed, each item opens its story), lead story (headline below the photo), Uttarakhand news with district chips, Pithoragarh news, Soar Special shows + latest episodes, National / Explainer / Your Pen, auto-updating **weather** (Open-Meteo, every 15 min, all 13 districts), **Thought of the Day**, **Blood Donor Initiative**, Facebook + YouTube cards, latest YouTube videos.
- **Soar Special:** each episode = YouTube link (thumbnail picked up automatically; card opens YouTube) + embedded player + written article on one page.
- **Blood donors:** directory search by district + blood group (screenshot design); public number + *Contact* button only with donor consent; **admin-customisable bilingual registration form**; registrations land in the admin as *pending* until approved.
- **Advertisements:** a 5-second popup ad (with X) whenever a reader opens a story or a new section. Ads rotate one by one and loop; the admin sets the duration. Rotating banner slots appear on home, article, listing and quote pages, and empty slots invite advertisers. The contact strip reads "विज्ञापन | अपने क्षेत्र की खबरें तथा उचित दरों में विज्ञापन ( प्रचार ) हेतु सम्पर्क करें :- +91 93899 25581". Ad clicks are counted.
- **आज का विचार:** an eye-catching standalone homepage section plus its own page (`/aaj-ka-vichar`) with previous thoughts. The **ताज़ा प्रकाशित** grid shows the latest stories.
- **Motion:** every card animates on entrance, hover and press, including cards added later from the admin. The effects use squash & stretch, anticipation, staging, follow-through, slow-in/out, arcs, secondary actions, snappy timing and exaggerated feedback. Motion is turned off for visitors who choose reduced motion.
- **Share links:** `/api/share/<slug>` shows a title, image and summary preview on WhatsApp and Facebook.
- **SEO:** clean slugs (`/news/<slug>`), per-page title/description/Open Graph, NewsArticle JSON-LD, `/sitemap.xml` (auto), `robots.txt`.

## Homepage, SEO & site tools

- **Homepage order:** navbar → Breaking News → header ad → ताज़ा प्रकाशित → आज का विचार → ad → पिथौरागढ़ → रक्तदाता अभियान → ad → उत्तराखंड → सोर स्पेशल → हेल्थ → आपकी कलम → संस्कृति → पर्यटन (मंदिर · अन्य पर्यटन स्थल) → मौसम → ad → हमसे जुड़ें → YouTube videos → ad. Each section can be hidden in *Site Settings → Homepage sections*.
- **New categories:** Health (`/category/health`), Culture (`/category/sanskriti`) and Tourism (`/paryatan`), which groups Temples (`/category/mandir`) and Other Tourist Places (`/category/paryatan-sthal`).
- **Top ad slider:** tick *Show in the homepage top slider* on up to 3 ads. They rotate every 3 seconds below Breaking News; the count and speed are set in Site Settings.
- **Tap an ad to call:** every advertisement (slider, banner slots, popup, empty "advertise here" slots, contact strip) opens a popup with **Call** and **WhatsApp** buttons, plus **Visit website** when the ad has a link. Taps are counted as clicks.
- **Soar Special shows** can be added and deleted in admin; a show that still has episodes cannot be deleted.
- **Clean start:** no demo stories or stock images. Every photo and story comes from the admin. The v4 migration removes the old demo stories from existing databases.
- **Photos & YouTube inside stories:** use the *Insert photo* and *Insert YouTube video* buttons in the article editor. They add `[photo: …]` and `[youtube: …]` lines between paragraphs.
- **SEO / GEO / AEO:** per-page titles and descriptions, canonical URL, Open Graph and Twitter cover image, JSON-LD (NewsMediaOrganization, WebSite, NewsArticle, BreadcrumbList, FAQPage, VideoObject). The site also serves `/sitemap.xml`, `/news-sitemap.xml`, `/robots.txt`, `/llms.txt` and `/.well-known/ard.json`.
- **Link previews:** WhatsApp, Facebook, X and AI crawlers get server-rendered pages (`/api/og`) with the story's cover photo, or else `public/og-cover.jpg`. The homepage preview uses the static tags in `public/index.html`; update the domain there if the site moves off `soarsamachar.vercel.app`.
- **Pages:** About (with FAQ), Contact, Advertise with us, Privacy policy, Terms & conditions and Disclaimer. Page texts can be edited in *Site Settings → Pages*.
- **Forms:** browser and server validation, a hidden honeypot field, a minimum fill time and per-IP rate limits. Contact and advertise messages arrive in *Admin → Messages*.
- **Analytics:** anonymous, cookie-free page-view counts, shown in *Admin → Analytics* (views, visitors, top pages, sources, devices). You can also add a Google Analytics 4 ID in Site Settings.
- **Security:**
  - Changing the admin password logs out every other device.
  - The dashboard warns while the default password is in use.
  - Links refuse `javascript:` and `//host` (no open redirects).
  - Rate limits can't be bypassed with a fake `X-Forwarded-For` header. When self-hosting behind nginx, set `TRUST_PROXY=1`.
  - Security headers (CSP frame-ancestors, HSTS, nosniff) are sent on every response.
- **Speed:**
  - `public/index.html` starts loading site data (`/api/bootstrap`, `/api/home`, `/api/ads`) while the JavaScript bundle downloads. It also preloads the first slider and lead-story images.
  - The last response of each public API call is kept in the browser (`src/api/cache.js`), so repeat visits show real cards immediately and refresh them in the background.
  - First visits show skeleton cards instead of a spinner. The slider and Breaking News keep their space while loading, so the page doesn't jump.
  - Fonts load without blocking the first paint.
- **Smooth scrolling:** [Lenis](https://github.com/darkroomengineering/lenis) runs on the public site (mouse wheel and trackpad; touch scrolling stays native). It is off in the admin panel, on low-FPS devices and when the reader prefers reduced motion.
- **Instant updates:** every admin save or delete shows on the website straight away, including tabs that are already open (BroadcastChannel), without a reload. Public API responses use `Cache-Control: no-cache` with ETags, so nothing is served stale.
- **Menu & section titles:** *Site Settings → Menu & section titles* renames any menu item, homepage section heading, footer heading or button (Hindi and English). Leave a box empty to keep the built-in text.
- **AI agents:** `/.well-known/ard.json` (Agent Resource Discovery manifest, linked with `<link rel="ard">`) lists the news sitemaps and the public JSON news API.
- **Low-FPS devices:** slow phones (or below 40 fps while scrolling) switch to `html.low-perf`, which turns off card animations and hover effects.

## Admin CMS — `/admin`
Default login: **username** `soarsamachar` · **password** `Soarsamacharbypiyush2003`

*Update / Reset Password* (admin sidebar): change username/password (current password required, min 8 characters, strength meter), or reset to the default login.
**Forgot password?** Add `ADMIN_RESET_CREDENTIALS=1` in Vercel env vars and redeploy → default login works again → set a new password → remove the variable. (`ADMIN_USERNAME` / `ADMIN_PASSWORD` env vars override the defaults.)

Single super-admin with full permissions:
Dashboard · News (bilingual, category/district, upload-only photos, featured/breaking/draft, SEO fields) · Breaking News · Soar Special shows & episodes · YouTube videos · Daily quotes (auto-rotate or pin) · **Advertisements** (area/paid, popup/banner, schedule, click counts) · Blood donors (approve/reject/edit/delete/availability/active, custom answers) · **Donor Form Builder** · Site settings (logo, names, tagline, Facebook/YouTube links, YouTube channel ID for auto videos, contact, homepage toggles, about/footer text, SEO) · Update / Reset Password · Backup & SEO tools.

Images are **upload only** (JPG/PNG/WEBP/GIF), compressed in the browser and stored in Neon (`/api/media/:id`).

## Run locally
```bash
npm install
cp .env.example .env.local   # set DATABASE_URL (Neon or local Postgres)
npm run server               # API on :5000 (creates tables + starter content on first request)
npm start                    # React dev server on :3000 (proxies /api to :5000)
```

## Tests
```bash
npm test                     # React component tests (Jest)
npm run test:api             # API integration tests (needs local Postgres; TEST_DATABASE_ADMIN_URL)
npm run test:e2e             # Browser end-to-end (Playwright), server must run on a fresh DB
```

## Deploy (Vercel)
Set `DATABASE_URL` (and ideally `ADMIN_SECRET`) in the Vercel project. `vercel.json` routes `/api/*` and `/sitemap.xml` to `api/index.js` and everything else to the SPA.
SSL is provided by Vercel; Neon keeps point-in-time history for restores, and *Account & Backup* downloads a JSON backup.
For Google Search Console, verify the domain (DNS) and submit `https://<your-domain>/sitemap.xml`.

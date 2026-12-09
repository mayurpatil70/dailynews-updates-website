// Run: start the server on a FRESH database, then:  BASE=http://localhost:5000 node e2e/admin-and-site.e2e.js /tmp/out
// Manual-style end-to-end check of public site + every admin CMS section (real browser, real API + Postgres).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE || 'http://localhost:5055';
const OUT = process.argv[2];
const USERNAME = 'soarsamachar';
const PASSWORD = 'Soarsamacharbypiyush2003';
const results = [];
const ok = (name, cond, extra = '') => {
  results.push({ name, pass: !!cond, extra });
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? ' — ' + extra : ''}`);
};

// tiny valid PNG (red 2x2)
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP4z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==', 'base64');
const pngPath = path.join(OUT, 'test.png');
fs.writeFileSync(pngPath, png);
const txtPath = path.join(OUT, 'not-image.txt');
fs.writeFileSync(txtPath, 'hello');

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  const page = await ctx.newPage();
  // three wide advertisement posters for the top slider
  const slidePaths = [];
  for (const [i, [a, b, label]] of [['#ff512f', '#dd2476', 'ZORKO · Pithoragarh'], ['#1d976c', '#93f9b9', 'Himalaya Sweets'], ['#4776e6', '#8e54e9', 'Kumaon Mobile Store']].entries()) {
    await page.setContent(`<div style="width:1600px;height:500px;display:flex;align-items:center;justify-content:center;background:linear-gradient(120deg,${a},${b});font:900 110px sans-serif;color:#fff;text-shadow:0 6px 0 rgba(0,0,0,.25)">${label}</div>`);
    const p = path.join(OUT, `slide-${i + 1}.png`);
    await page.locator('div').first().screenshot({ path: p });
    slidePaths.push(p);
  }
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // block slow third-party hosts the container can't reach
  await page.route(/images\.unsplash\.com|i\.ytimg\.com|fonts\.g|open-meteo|youtube/, (r) => r.abort());

  // ---------------- PUBLIC HOME (fresh site: no demo stories, no stock images) ----------------
  await page.goto(BASE + '/');
  await page.waitForSelector('#pithoragarh');
  ok('Default language is Hindi', (await page.getAttribute('html', 'lang')) === 'hi' && (await page.getAttribute('[data-testid="language-toggle"]', 'aria-checked')) === 'true');
  ok('Fresh site: breaking strips stay hidden until the admin adds breaking news', (await page.$('.topbar-ticker')) === null && (await page.$('[data-testid="breaking-ticker"]')) === null);
  ok('Fresh site has no demo stories (hero removed, sections show empty state)', (await page.$('[data-testid="hero-main"]')) === null && (await page.$$('.news-card')).length === 0 && (await page.$$('.state-box')).length >= 1);
  ok('No stock (Unsplash) images anywhere', !(await page.content()).includes('images.unsplash.com'));
  const order = await page.evaluate(() => {
    const sel = ['[data-testid="ad-slot-home-header"]', '#latest, [data-testid="latest-published"]', '[data-testid="quote-widget"]', '[data-testid="ad-slot-home-1"]', '#pithoragarh', '[data-testid="blood-highlight"]', '[data-testid="ad-slot-home-2"]', '#uttarakhand', '#soar-special', '#health', '#aapki-kalam', '#sanskriti', '#paryatan', '#weather', '[data-testid="ad-slot-home-3"]', '#connect', '#videos', '[data-testid="ad-slot-home-bottom"]'];
    const els = sel.map((x) => document.querySelector(x));
    if (els.some((e) => !e)) return `missing ${sel[els.findIndex((e) => !e)]}`;
    for (let i = 1; i < els.length; i++) if (!(els[i - 1].compareDocumentPosition(els[i]) & Node.DOCUMENT_POSITION_FOLLOWING)) return `out of order at ${sel[i]}`;
    return 'ok';
  });
  ok('Homepage order: header ad · ताज़ा प्रकाशित · आज का विचार · ad · पिथौरागढ़ · रक्तदाता · ad · उत्तराखंड · सोर स्पेशल · हेल्थ · आपकी कलम · संस्कृति · मौसम · ad · हमसे जुड़ें · YouTube · ad', order === 'ok', order);
  const homeHtml = await page.content();
  ok('Hindi section titles', ['पिथौरागढ़ की खबरें', 'उत्तराखंड की खबरें', 'हेल्थ', 'संस्कृति', 'आपकी कलम', 'हमसे जुड़ें'].every((x) => homeHtml.includes(x)));
  const footer = await page.textContent('[data-testid="site-footer"]');
  ok('Footer: महत्वपूर्ण लिंक with About / Contact / Advertise / Privacy / Disclaimer', (await page.$$eval('.footer-links a', (a) => a.map((x) => x.getAttribute('href')))).join(',') === '/about-us,/contact-us,/advertise-with-us,/privacy-policy,/disclaimer');
  ok('Footer: follow us, address, email, phone, copyright, registration', ['हमें फॉलो करें :-', 'पिथौरागढ़, उत्तराखंड', 'Soarsamachar@gmail.com', '+91 93899 25581', 'Soar Samachar. All Rights Reserved.', 'UDYAM-UK-09-0009037'].every((x) => footer.includes(x)), footer.slice(0, 300));
  ok('Footer: sections / Soar Special / district chips removed', !footer.includes('सेक्शन') && !footer.includes('वारदात') && (await page.$('.footer-districts')) === null);
  ok('Footer: "Crafted by Team HackerFromHills" (no heart) links to linktr.ee', footer.includes('Crafted by Team HackerFromHills') && !footer.includes('❤') && (await page.getAttribute('[data-testid="footer-credit"]', 'href')) === 'https://linktr.ee/hackerfromhills');
  await page.click('[data-testid="language-toggle"]');
  ok('Toggle switches to English', (await page.getAttribute('html', 'lang')) === 'en');
  ok('No "News Buzz"/"BUZZ" text anywhere', !(await page.content()).match(/News Buzz|BUZZ|न्यूज़ बज़/));
  ok('Bottom floating breaking bar removed', (await page.$('.floating-breaking-bar')) === null);
  ok('Tagline (EN) in header', (await page.textContent('.brand-tagline')).length > 3);
  ok('Facebook card links to page', (await page.getAttribute('[data-testid="facebook-link"]', 'href')) === 'https://www.facebook.com/share/1AV4tkUGCB/');
  ok('YouTube subscribe card present', (await page.getAttribute('[data-testid="youtube-link"]', 'href')).includes('youtube.com'));
  ok('Blood donor highlight on homepage', await page.isVisible('[data-testid="blood-highlight"]'));
  ok('Weather section on homepage', await page.isVisible('[data-testid="weather-widget"]'));
  ok('"Most Read" section removed', !(await page.content()).match(/Most Read|सबसे ज़्यादा पढ़ी गई/) && (await page.$('.trending-list')) === null);
  ok('आज का विचार is a standalone section (not in sidebar)', await page.$eval('[data-testid="quote-widget"]', (el) => !el.closest('aside')));
  const strip = await page.textContent('[data-testid="ad-contact"]');
  ok('Advertisement contact strip with +91 93899 25581', strip.includes('+91 93899 25581'), strip);
  await page.click('[data-testid="ad-slot-home-header"]');
  await page.waitForSelector('[data-testid="ad-contact-sheet"]');
  ok('Tapping an empty ad slot opens Call + WhatsApp for advertising', (await page.getAttribute('[data-testid="ad-sheet-call"]', 'href')) === 'tel:+919389925581' && (await page.getAttribute('[data-testid="ad-sheet-whatsapp"]', 'href')).startsWith('https://wa.me/919389925581?text='));
  await page.click('[data-testid="ad-sheet-close"]');
  await page.click('[data-testid="ad-contact-phone"]');
  ok('Advertisement strip number opens the same Call / WhatsApp popup', !!(await page.waitForSelector('[data-testid="ad-sheet-call"]')));
  await page.keyboard.press('Escape');
  ok('Escape closes the popup', (await page.$('[data-testid="ad-contact-sheet"]')) === null);
  ok('Thought of the day on homepage', await page.isVisible('[data-testid="quote-widget"]'));
  ok('Soar Special section shows 4 shows', (await page.$$('#soar-special [data-testid="show-card"]')).length === 4);
  const navText = await page.textContent('.nav-links');
  ok('Main menu has Tourism (with Temples / Other Tourist Places)', ['Home', 'National', 'Uttarakhand', 'Pithoragarh', 'Your Pen', 'Explainer', 'Tourism', 'Soar Special'].every((x) => navText.includes(x)), navText);
  await page.hover('.nav-dd:has(a[href="/paryatan"])');
  ok('Tourism dropdown lists Temples and Other Tourist Places', (await page.isVisible('.nav-dd a[href="/category/mandir"]')) && (await page.isVisible('.nav-dd a[href="/category/paryatan-sthal"]')));
  await page.mouse.move(5, 600);
  const head = await page.evaluate(() => ({
    og: document.querySelector('meta[property="og:image"]')?.content, canon: document.querySelector('link[rel=canonical]')?.href,
    ld: [...document.querySelectorAll('script[type="application/ld+json"]')].map((x) => x.text).join(' '),
  }));
  ok('Home SEO: cover image, canonical, Organization + WebSite JSON-LD', /og-cover\.jpg$/.test(head.og) && head.canon === BASE + '/' && head.ld.includes('NewsMediaOrganization') && head.ld.includes('SearchAction'), JSON.stringify(head).slice(0, 200));
  for (const [url, testid] of [['/disclaimer', 'page-disclaimer'], ['/advertise-with-us', 'page-advertise'], ['/privacy-policy', 'page-privacy'], ['/terms-conditions', 'page-terms']]) {
    await page.goto(BASE + url);
    await page.waitForSelector(`[data-testid="${testid}"]`);
  }
  ok('Disclaimer, Advertise with us, Privacy policy and Terms pages load', true);
  await page.goto(BASE + '/category/health');
  await page.waitForSelector('h1.section-head-title');
  ok('/category/health page exists', (await page.textContent('h1')).includes('Health'));
  await page.goto(BASE + '/');
  await page.waitForSelector('#pithoragarh');

  // Uttarakhand dropdown → 12 districts
  await page.click('.nav-dd:nth-of-type(1) .nav-dd-caret');
  const ddItems = await page.$$eval('.nav-dd-menu .nav-dd-grid a', (a) => a.map((x) => x.textContent));
  ok('Uttarakhand menu lists 12 districts (no Pithoragarh)', ddItems.length === 12 && !ddItems.includes('Pithoragarh'), ddItems.join(', '));
  await page.click('.nav-dd-menu a[href="/uttarakhand/almora"]');
  await page.waitForSelector('h1.section-head-title');
  ok('District page /uttarakhand/almora loads', (await page.textContent('h1')).includes('Almora'));

  await page.goto(BASE + '/');
  await page.waitForSelector('#pithoragarh');
  await page.locator('.nav-dd:has(a[href="/soar-special"])').locator('.nav-dd-caret').click();
  const showsDd = await page.$$eval('.nav-dd-menu a', (a) => a.map((x) => x.textContent.trim()));
  ok('Soar Special menu lists the 4 shows', ['The Social Desk', 'Wardat', 'Siyasatnama', 'Dewal (Folk Tales)'].every((s) => showsDd.includes(s)), showsDd.join(', '));
  await page.keyboard.press('Escape');

  // Language toggle
  await page.click('[data-testid="language-toggle"]');
  ok('Toggle switches back to Hindi', (await page.getAttribute('html', 'lang')) === 'hi' && (await page.textContent('.nav-links')).includes('उत्तराखंड'));
  await page.reload();
  await page.waitForSelector('#pithoragarh');
  ok('Language choice persists after reload', (await page.getAttribute('html', 'lang')) === 'hi');
  await page.click('[data-testid="language-toggle"]');

  // ---------------- CONTACT FORM (validation + spam protection) ----------------
  await page.goto(BASE + '/contact-us');
  await page.waitForSelector('[data-testid="contact-form"]');
  await page.click('[data-testid="contact-submit"]');
  ok('Contact form: empty submit shows validation errors', (await page.$$('[data-testid="contact-form"] .invalid-feedback')).length >= 3);
  ok('Contact form: honeypot field is hidden from people', (await page.$eval('#contact-website', (el) => el.getBoundingClientRect().right)) <= 0);
  await page.fill('#contact-name', 'Suresh Joshi');
  await page.fill('#contact-email', 'not-an-email');
  await page.fill('#contact-message', 'Please cover the road problem in our village.');
  await page.click('[data-testid="contact-submit"]');
  ok('Contact form: invalid email rejected in the browser', (await page.textContent('[data-testid="contact-form"]')).includes('valid email'));
  await page.fill('#contact-email', 'suresh@example.com');
  await page.waitForTimeout(2600); // a human takes a few seconds; instant submissions are treated as bots
  await page.click('[data-testid="contact-submit"]');
  await page.waitForSelector('[data-testid="contact-success"]');
  ok('Contact form: message sent', true);

  // ---------------- BLOOD DONOR (public) ----------------
  await page.goto(BASE + '/blood-donors');
  await page.waitForSelector('[data-testid="donor-form"]');
  const formText = await page.textContent('[data-testid="donor-form"]');
  ok('Registration form has all requested fields', ['Full name', 'Select district', 'Village / Area / Locality', 'Select blood group', 'Mobile number', 'Age', 'Availability for blood donation', 'verification', 'displayed publicly'].every((x) => formText.includes(x)));
  await page.click('[data-testid="donor-submit"]');
  ok('Empty submit shows validation errors', (await page.$$('[data-testid="donor-form"] .invalid-feedback')).length >= 4);
  await page.fill('#donor-full_name', 'Rahul Kumar');
  await page.selectOption('#donor-district', 'pithoragarh');
  await page.fill('#donor-area', 'Silthaam');
  await page.click('[data-testid="donor-form"] .bg-btn:has-text("A+")');
  await page.fill('#donor-mobile', '9876543210');
  await page.fill('#donor-age', '28');
  await page.check('#donor-consent');
  await page.check('#donor-share_phone');
  await page.click('[data-testid="donor-submit"]');
  await page.waitForSelector('[data-testid="donor-success"]');
  ok('Donor registration submitted', true);
  await page.click('[data-testid="dir-a-positive"]');
  await page.click('[data-testid="dir-search"]');
  await page.waitForTimeout(400);
  ok('Pending donor NOT public before approval', !(await page.content()).includes('Rahul Kumar'));

  // ---------------- ADMIN ----------------
  await page.goto(BASE + '/admin');
  await page.waitForSelector('[data-testid="admin-login"]');
  ok('/admin shows login form', true);
  await page.fill('#login-user', 'badal123');
  await page.fill('#login-pass', 'badal123');
  await page.click('[data-testid="admin-login"] button[type=submit]');
  await page.waitForSelector('.alert-danger');
  ok('Old credentials rejected', true);
  await page.fill('#login-user', 'Soarsamacharbypiyush2003');
  await page.fill('#login-pass', PASSWORD);
  await page.click('[data-testid="admin-login"] button[type=submit]');
  await page.waitForSelector('.alert-danger');
  ok('Old username Soarsamacharbypiyush2003 rejected', true);
  await page.fill('#login-user', USERNAME);
  await page.fill('#login-pass', PASSWORD);
  await page.click('[data-testid="admin-login"] button[type=submit]');
  await page.waitForSelector('[data-testid="admin-dashboard"]');
  ok('Login with soarsamachar / Soarsamacharbypiyush2003 works', true);
  await page.screenshot({ path: path.join(OUT, 'admin-dashboard.png') });

  const toast = async () => {
    const t = await page.waitForSelector('[data-testid="admin-toast"] >> visible=true');
    const txt = await t.textContent();
    await page.waitForTimeout(50);
    return txt;
  };
  const clearToasts = () => page.evaluate(() => document.querySelectorAll('[data-testid="admin-toast"]').forEach((e) => { e.style.display = 'none'; }));

  // Donors: see submission + answers, approve
  await page.click('a[href="/admin/donors"]');
  await page.waitForSelector('[data-testid="admin-donors"] tbody tr td');
  await page.waitForSelector('text=Rahul Kumar');
  const row = page.locator('tr', { hasText: 'Rahul Kumar' });
  ok('Website registration stored in admin', await row.count() === 1);
  ok('Custom answer (age) visible in admin', (await row.textContent()).includes('Age: 28'));
  await clearToasts();
  await row.locator('[data-testid="approve-donor"]').click();
  ok('Approve donor saves', (await toast()).includes('approved'));
  await page.waitForTimeout(300);
  ok('Status shows approved', (await page.locator('tr', { hasText: 'Rahul Kumar' }).textContent()).includes('approved'));

  // Articles: create with upload
  await page.click('a[href="/admin/articles"]');
  await page.waitForSelector('[data-testid="admin-articles"]');
  await page.click('[data-testid="crud-new"]');
  await page.click('[data-testid="crud-save"]');
  ok('Admin form validation: empty headline blocked before saving', (await page.textContent('[data-testid="crud-form"]')).includes('Write the headline in Hindi or English'));
  ok('Category list includes Health and Culture', (await page.$$eval('#f-category option', (o) => o.map((x) => x.value))).some((v) => v === 'health') && (await page.$$eval('#f-category option', (o) => o.map((x) => x.value))).includes('sanskriti'));
  ok('Article editor has NO image-URL text box (upload only)', (await page.$$('[data-testid="crud-form"] input[type=url], [data-testid="crud-form"] input[placeholder*="http" i]')).length === 0);
  await page.selectOption('#f-category', 'uttarakhand');
  await page.selectOption('#f-district', 'bageshwar');
  await page.fill('#f-title_hi', 'बागेश्वर में नया पुल तैयार');
  await page.fill('#f-title_en', 'New bridge ready in Bageshwar');
  await page.fill('#f-summary_en', 'A new bridge connects villages.');
  await page.fill('#f-content_en', 'Para one.\n\nPara two.');
  await page.click('#f-content_en');
  await page.keyboard.press('End');
  await page.click('[data-testid="f-content_en-insert-video"]');
  await page.fill('[data-testid="f-content_en-yt-url"]', 'https://youtu.be/dQw4w9WgXcQ');
  await page.click('[data-testid="f-content_en-yt-add"]');
  ok('Insert YouTube video adds a media line inside the story', (await page.inputValue('#f-content_en')).includes('[youtube: https://youtu.be/dQw4w9WgXcQ]'));
  page.once('dialog', (d) => d.accept('Bridge photo'));
  await clearToasts();
  await page.setInputFiles('[data-testid="f-content_en-photo-input"]', pngPath);
  ok('Insert photo uploads and adds a photo line inside the story', (await toast()).includes('Photo added') && /\[photo: \/api\/media\/\d+ \| Bridge photo\]/.test(await page.inputValue('#f-content_en')));
  await page.fill('#f-seo_title', 'x'.repeat(130));
  await page.click('[data-testid="crud-save"]');
  ok('SEO title over 120 characters is blocked with a message', (await page.textContent('[data-testid="crud-form"]')).includes('Maximum 120 characters'));
  await page.fill('#f-seo_title', 'New bridge in Bageshwar connects 12 villages');
  ok('Search-result preview shows the meta title', (await page.textContent('.snippet-preview')).includes('New bridge in Bageshwar connects 12 villages'));
  await page.fill('#f-content_hi', 'पहला पैराग्राफ।\n\nदूसरा पैराग्राफ।');
  ok('Author defaults to desk (EN/HI)', (await page.inputValue('#f-author_en')) === 'Soar Samachar Desk' && (await page.inputValue('#f-author_hi')) === 'सोर समाचार डेस्क');
  await clearToasts();
  await page.setInputFiles('[data-testid="f-image_url-input"]', txtPath);
  ok('Non-image upload rejected', (await toast()).toLowerCase().includes('only image'));
  await clearToasts();
  await page.setInputFiles('[data-testid="f-image_url-input"]', pngPath);
  ok('Image upload works', (await toast()).includes('uploaded'));
  const imgSrc = await page.getAttribute('.image-upload-preview', 'src');
  ok('Uploaded image stored in DB (/api/media/:id)', /^\/api\/media\/\d+$/.test(imgSrc), imgSrc);
  await page.check('#f-is_featured');
  await clearToasts();
  await page.click('[data-testid="crud-save"]');
  ok('Article create saves', (await toast()).includes('saved'));
  await page.waitForSelector('text=New bridge ready in Bageshwar');
  // edit
  await page.locator('tr', { hasText: 'New bridge ready in Bageshwar' }).locator('button[title=Edit]').click();
  await page.fill('#f-title_en', 'New bridge opened in Bageshwar');
  await clearToasts();
  await page.click('[data-testid="crud-save"]');
  ok('Article edit saves', (await toast()).includes('saved'));
  await page.waitForSelector('text=New bridge opened in Bageshwar');
  // a Health story so the new homepage section has content
  await page.click('[data-testid="crud-new"]');
  await page.selectOption('#f-category', 'health');
  await page.fill('#f-title_en', 'Free eye camp in Pithoragarh');
  await page.fill('#f-title_hi', 'पिथौरागढ़ में निःशुल्क नेत्र शिविर');
  await page.fill('#f-content_en', 'Doctors will check eyes for free.');
  await clearToasts();
  await page.click('[data-testid="crud-save"]');
  ok('Health story saves', (await toast()).includes('saved'));
  await page.click('[data-testid="crud-new"]');
  ok('Category list includes Temples and Other Tourist Places', (await page.$$eval('#f-category option', (o) => o.map((x) => x.value))).join(',').includes('mandir,paryatan-sthal'));
  await page.selectOption('#f-category', 'mandir');
  await page.fill('#f-title_en', 'Patal Bhuvaneshwar cave temple');
  await page.fill('#f-title_hi', 'पाताल भुवनेश्वर गुफा मंदिर');
  await page.fill('#f-content_en', 'A limestone cave temple near Gangolihat.');
  await clearToasts();
  await page.click('[data-testid="crud-save"]');
  ok('Temple story saves', (await toast()).includes('saved'));
  await page.locator('tr', { hasText: 'Patal Bhuvaneshwar' }).locator('button[title=Edit]').click();
  await page.waitForSelector('#f-content_en');
  ok('Editing loads the full story text', (await page.inputValue('#f-content_en')).includes('limestone cave'));
  await page.click('[data-testid="crud-form"] button:has-text("Cancel")');
  const media = await page.request.get(BASE + imgSrc);
  ok('Uploaded image is served', media.ok() && media.headers()['content-type'] === 'image/png');

  // Breaking news linked to the article
  await page.click('a[href="/admin/breaking"]');
  await page.waitForSelector('[data-testid="admin-breaking"]');
  await page.click('[data-testid="crud-new"]');
  const optVal = await page.$eval('#f-article_id', (s) => [...s.options].find((o) => o.textContent.includes('New bridge opened')).value);
  await page.selectOption('#f-article_id', optVal);
  ok('Ticker text auto-fills from linked story', (await page.inputValue('#f-text_en')).includes('New bridge opened'));
  await page.fill('#f-text_en', 'BREAKING: Bageshwar bridge opened');
  await page.fill('#f-sort_order', '-1');
  await clearToasts();
  await page.click('[data-testid="crud-save"]');
  ok('Breaking news saves', (await toast()).includes('saved'));

  // Episode with YouTube link
  await page.click('a[href="/admin/episodes"]');
  await page.waitForSelector('[data-testid="admin-episodes"]');
  await page.click('[data-testid="crud-new"]');
  await page.selectOption('#f-show_slug', 'wardat');
  await page.fill('#f-youtube_url', 'https://youtu.be/dQw4w9WgXcQ?si=abc');
  ok('Pasting YouTube link shows thumbnail preview', (await page.getAttribute('[data-testid="yt-preview"] img', 'src')) === 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg');
  await page.fill('#f-title_en', 'Wardat Episode One');
  await page.fill('#f-title_hi', 'वारदात एपिसोड एक');
  await page.fill('#f-article_en', 'Written story for the episode.');
  await page.fill('#f-episode_number', '1');
  await clearToasts();
  await page.click('[data-testid="crud-save"]');
  ok('Episode saves', (await toast()).includes('saved'));

  // Video
  await page.click('a[href="/admin/videos"]');
  await page.waitForSelector('[data-testid="admin-videos"]');
  await page.click('[data-testid="crud-new"]');
  await page.fill('#f-youtube_url', 'https://www.youtube.com/watch?v=jNQXAC9IVRw');
  await page.fill('#f-title_en', 'Me at the zoo');
  await clearToasts();
  await page.click('[data-testid="crud-save"]');
  ok('YouTube video saves', (await toast()).includes('saved'));

  // Quote + pin
  await page.click('a[href="/admin/quotes"]');
  await page.waitForSelector('[data-testid="admin-quotes"]');
  await page.click('[data-testid="crud-new"]');
  await page.fill('#f-text_en', 'Test quote of the day');
  await page.fill('#f-text_hi', 'आज का परीक्षण विचार');
  await page.fill('#f-author_en', 'Soar Team');
  await clearToasts();
  await page.click('[data-testid="crud-save"]');
  ok('Quote saves', (await toast()).includes('saved'));
  await clearToasts();
  await page.locator('tr', { hasText: 'Test quote of the day' }).locator('button[title*="Pin"]').click();
  ok('Quote pin saves', (await toast()).includes('pinned'));

  // Shows edit
  await page.click('a[href="/admin/shows"]');
  await page.waitForSelector('text=The Social Desk');
  await page.locator('tr', { hasText: 'Siyasatnama' }).locator('button[title=Edit]').click();
  await page.fill('#f-tagline_en', 'Politics, fully explained');
  await clearToasts();
  await page.click('[data-testid="crud-save"]');
  ok('Show edit saves', (await toast()).includes('saved'));
  await page.click('[data-testid="crud-new"]');
  await page.fill('#f-name_hi', 'पहाड़ की बात');
  await page.fill('#f-name_en', 'Pahad Ki Baat');
  await clearToasts();
  await page.click('[data-testid="crud-save"]');
  ok('New Soar Special show can be added', (await toast()).includes('saved'));
  await page.waitForSelector('tr:has-text("Pahad Ki Baat")');
  page.once('dialog', (d) => d.accept());
  await clearToasts();
  await page.locator('tr', { hasText: 'Pahad Ki Baat' }).locator('button[title=Delete]').click();
  ok('A show without episodes can be deleted', (await toast()).includes('Deleted'));

  // Settings
  await page.click('a[href="/admin/settings"]');
  await page.waitForSelector('[data-testid="settings-form"]');
  ok('Settings has Facebook link prefilled', (await page.inputValue('#f-facebookUrl')) === 'https://www.facebook.com/share/1AV4tkUGCB/');
  await page.fill('#f-taglineEn', 'Only the News That Is True!');
  await page.fill('#f-bloodHelpline', '+91 99999 00000');
  await clearToasts();
  await page.click('[data-testid="settings-save"]');
  ok('Settings save', (await toast()).includes('saved'));

  const settingsText = await page.textContent('[data-testid="settings-form"]');
  ok('Settings: share cover image, homepage sections, footer & legal, policy pages, SEO & analytics', ['Social share cover image', 'Homepage sections', 'हेल्थ (Health)', 'Registration number', 'Disclaimer – English', 'Google Search Console', 'Google Analytics 4'].every((x) => settingsText.includes(x)), ['Social share cover image', 'Homepage sections', 'हेल्थ (Health)', 'Registration number', 'Disclaimer – English', 'Google Search Console', 'Google Analytics 4'].filter((x) => !settingsText.includes(x)).join(','));
  ok('Settings: registration number prefilled', (await page.inputValue('#f-registrationNumber')) === 'UDYAM-UK-09-0009037');
  await page.fill('#f-gaMeasurementId', 'UA-123');
  await page.click('[data-testid="settings-save"]');
  ok('Settings validation: wrong GA4 id blocked', (await page.textContent('[data-testid="settings-form"]')).includes('Format: G-XXXXXXXXXX'));
  await page.fill('#f-gaMeasurementId', '');

  // Messages from the contact form
  await page.click('a[href="/admin/messages"]');
  await page.waitForSelector('[data-testid="admin-messages"] tr:has-text("Suresh Joshi")');
  ok('Contact message arrives in Admin → Messages as new', (await page.locator('tr', { hasText: 'Suresh Joshi' }).textContent()).includes('new'));
  await clearToasts();
  await page.locator('tr', { hasText: 'Suresh Joshi' }).locator('select').selectOption('replied');
  ok('Message status can be changed', (await toast()).includes('Updated'));

  // Analytics (Playwright is flagged as automated, so record views like a normal browser would)
  for (const p of ['/', '/', '/category/health']) {
    await page.request.post(BASE + '/api/track', { data: { p, r: 'https://www.google.com/', v: 1 }, headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 13) Chrome/120 Mobile Safari/537.36' } });
  }
  await page.click('a[href="/admin/analytics"]');
  await page.waitForSelector('[data-testid="admin-analytics"] .an-chart');
  const an = await page.textContent('[data-testid="admin-analytics"]');
  ok('Analytics page: views today, top pages, sources, devices', an.includes('Page views today') && an.includes('/category/health') && an.includes('google') && an.includes('mobile'));
  await page.screenshot({ path: path.join(OUT, 'admin-analytics.png') });

  // Donor form builder: add a field, remove "age"
  try {
    await page.click('a[href="/admin/donor-form"]', { timeout: 8000 });
  } catch (e) {
    await page.screenshot({ path: path.join(OUT, 'fail.png') });
    console.log('URL', page.url(), 'ERRORS', errors);
    console.log((await page.content()).replace(/<style[\s\S]*?<\/style>/g, '').slice(0, 1500));
    throw e;
  }
  await page.waitForSelector('[data-testid="admin-donor-form"]');
  ok('Core fields cannot be removed', await page.locator('[data-testid="builder-field-mobile"] button[aria-label^="Remove"]').isDisabled());
  await page.click('[data-testid="form-add-field"]');
  const last = page.locator('.builder-field').last();
  await last.locator('[aria-label="Field ID"]').fill('occupation');
  await last.locator('[aria-label="Type"]').selectOption('select');
  await last.locator('[aria-label="Label – Hindi"]').fill('व्यवसाय');
  await last.locator('[aria-label="Label – English"]').fill('Occupation');
  await last.locator('button:has-text("Add option")').click();
  await last.locator('button:has-text("Add option")').click();
  const opts = last.locator('input[placeholder="Label – English"]');
  await opts.nth(0).fill('Student');
  await opts.nth(1).fill('Farmer');
  await last.locator('input[placeholder="Label – Hindi"]').nth(0).fill('छात्र');
  await last.locator('input[placeholder="Label – Hindi"]').nth(1).fill('किसान');
  page.once('dialog', (d) => d.accept());
  await page.locator('[data-testid="builder-field-age"] button[aria-label^="Remove"]').click();
  await clearToasts();
  await page.click('[data-testid="form-save"]');
  ok('Donor form builder saves', (await toast()).includes('saved'));
  await page.reload();
  await page.waitForSelector('[data-testid="admin-donor-form"]');
  ok('Builder changes persisted (occupation added, age removed)', (await page.$('[data-testid="builder-field-occupation"]')) && !(await page.$('[data-testid="builder-field-age"]')));

  // ---------------- VERIFY ON PUBLIC SITE ----------------
  const pub = await ctx.newPage();
  await pub.route(/images\.unsplash\.com|i\.ytimg\.com|fonts\.g|open-meteo|youtube/, (r) => r.abort());
  await pub.addInitScript(() => { if (!localStorage.getItem('soar-lang')) localStorage.setItem('soar-lang', 'en'); });
  await pub.goto(BASE + '/');
  await pub.waitForSelector('[data-testid="latest-published"]');
  ok('New story appears in ताज़ा प्रकाशित', (await pub.textContent('[data-testid="latest-published"]')).includes('New bridge opened in Bageshwar'));
  ok('Health story appears in the Health section', (await pub.textContent('#health')).includes('Free eye camp in Pithoragarh'));
  await pub.locator('#uttarakhand').scrollIntoViewIfNeeded();
  await pub.waitForTimeout(1200);
  const animStates = await pub.$$eval('#uttarakhand .news-card', (els) => els.map((e) => e.className));
  ok('Cards get the motion system and finish their entrance animation', animStates.length > 0 && animStates.every((c) => c.includes('anim-card') && c.includes('anim-in')), animStates.join(' | '));
  await pub.evaluate(() => window.scrollTo(0, 0));
  ok('Breaking News ticker (top strip + homepage box) sits above the header ad', (await pub.textContent('.topbar-ticker-label')).includes('Breaking News') && (await pub.textContent('[data-testid="breaking-ticker"]')).includes('Breaking News') && await pub.$eval('[data-testid="breaking-ticker"]', (el) => !!(el.compareDocumentPosition(document.querySelector('[data-testid="ad-slot-home-header"]')) & Node.DOCUMENT_POSITION_FOLLOWING)));
  ok('Breaking ticker shows new item', (await pub.textContent('.topbar-ticker')).includes('BREAKING: Bageshwar bridge opened'));
  const tickHref = await pub.getAttribute('.topbar-ticker-link:has-text("Bageshwar bridge")', 'href');
  ok('Breaking item opens linked story', tickHref && tickHref.startsWith('/news/new-bridge'), tickHref);
  ok('Pinned quote shown', (await pub.textContent('[data-testid="quote-widget"]')).includes('Test quote of the day'));
  await pub.click('[data-testid="latest-published"] .latest-card-title a:has-text("New bridge opened")');
  await pub.waitForSelector('.article-title');
  ok('Article page byline "Soar Samachar Desk"', (await pub.textContent('.article-meta')).includes('Soar Samachar Desk'));
  ok('Article URL is a clean slug', /\/news\/[a-z0-9-]+$/.test(pub.url()), pub.url());
  ok('Photo inside the story is shown between paragraphs', (await pub.getAttribute('[data-testid="article-inline-photo"] img', 'src')).startsWith('/api/media/') && (await pub.textContent('[data-testid="article-inline-photo"]')).includes('Bridge photo'));
  ok('YouTube video inside the story is embedded', (await pub.getAttribute('[data-testid="article-inline-video"] iframe', 'src')) === 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
  const artSeo = await pub.evaluate(() => [...document.querySelectorAll('script[type="application/ld+json"]')].map((x) => x.text).join(' '));
  ok('Article SEO: NewsArticle + BreadcrumbList JSON-LD', artSeo.includes('"NewsArticle"') && artSeo.includes('"BreadcrumbList"'));
  ok('Article meta title from admin SEO field', (await pub.title()).startsWith('New bridge in Bageshwar connects 12 villages'));
  const artSlug = pub.url().split('/news/')[1];
  const wa = await pub.request.get(`${BASE}/news/${artSlug}`, { headers: { 'User-Agent': 'WhatsApp/2.23.20.0 A' } });
  const waHtml = await wa.text();
  ok('WhatsApp/Facebook preview: server-rendered title + uploaded cover image', waHtml.includes('property="og:title" content="New bridge in Bageshwar connects 12 villages"') && /og:image" content="[^"]*\/api\/media\/\d+"/.test(waHtml));
  const gpt = await (await pub.request.get(`${BASE}/news/${artSlug}`, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; GPTBot/1.2)' } })).text();
  ok('AI crawlers get readable story text', gpt.includes('<p>पहला पैराग्राफ।</p>'));
  for (const [u, re] of [['/robots.txt', /Sitemap: .*sitemap\.xml/], ['/sitemap.xml', /\/category\/health/], ['/news-sitemap.xml', /news:news/], ['/llms.txt', /## Latest stories/]]) {
    ok(`${u} is served`, re.test(await (await pub.request.get(BASE + u)).text()));
  }
  await pub.goto(BASE + '/');
  await pub.waitForSelector('[data-testid="latest-published"]');
  ok('Tagline updated from settings', (await pub.textContent('.brand-tagline')).includes('Only the News That Is True!'));
  const vHref = await pub.getAttribute('[data-testid="video-card"]', 'href');
  ok('Video card redirects to YouTube', vHref === 'https://www.youtube.com/watch?v=jNQXAC9IVRw', vHref);
  ok('Video card uses YouTube thumbnail', (await pub.getAttribute('[data-testid="video-card"] img', 'src')).includes('i.ytimg.com/vi/jNQXAC9IVRw'));
  const epHref = await pub.getAttribute('[data-testid="episode-card"] a.video-thumb', 'href');
  ok('Episode thumbnail redirects to YouTube', epHref === 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', epHref);
  await pub.click('[data-testid="episode-card"] .episode-read');
  try {
    await pub.waitForSelector('[data-testid="episode-player"]', { timeout: 10000 });
  } catch (e) {
    console.log('URL', pub.url());
    await pub.screenshot({ path: path.join(OUT, 'fail-episode.png') });
    throw e;
  }
  ok('Episode page: video + written story together', (await pub.textContent('.article')).includes('Written story for the episode.'));
  await pub.goto(BASE + '/soar-special/siyasatnama');
  await pub.waitForSelector('.show-hero');
  ok('Show edit visible publicly', (await pub.textContent('.show-hero')).includes('Politics, fully explained'));

  await pub.goto(BASE + '/blood-donors');
  await pub.waitForSelector('[data-testid="donor-form"]');
  const f2 = await pub.textContent('[data-testid="donor-form"]');
  ok('Public form shows new field, hides removed field', f2.includes('Occupation') && !f2.includes('Enter your age'));
  ok('New dropdown options visible', (await pub.$$eval('#donor-occupation option', (o) => o.map((x) => x.textContent))).includes('Farmer'));
  await pub.click('[data-testid="dir-a-positive"]');
  await pub.click('[data-testid="dir-search"]');
  await pub.waitForSelector('[data-testid="donor-list"]');
  const list = await pub.textContent('[data-testid="donor-list"]');
  ok('Approved donor appears in directory', list.includes('Rahul Kumar') && list.includes('Pithoragarh · Silthaam'));
  ok('Directory shows consent badge + Contact button', list.includes('Consent to contact') && (await pub.getAttribute('[data-testid="donor-list"] a.btn-success', 'href')) === 'tel:+919876543210');
  // Hindi directory + form
  await pub.click('[data-testid="language-toggle"]');
  await pub.waitForTimeout(200);
  const hiPage = await pub.textContent('.blood-page');
  ok('Hindi: directory + form translated', ['रक्तदाता खोजें', '1. अपना जिला चुनें', '2. ब्लड ग्रुप चुनें', 'संपर्क करें', 'संपर्क की सहमति', 'उपलब्धता की पुष्टि जरूरी', 'रक्तदाता पंजीकरण फॉर्म', 'व्यवसाय', 'जरूरत पड़ने पर रक्तदान कर सकता/सकती हूं'].every((x) => hiPage.includes(x)));
  await pub.setViewportSize({ width: 390, height: 844 });
  await pub.screenshot({ path: path.join(OUT, 'mobile-blood-hi.png'), fullPage: true });
  await pub.click('[data-testid="language-toggle"]');
  await pub.goto(BASE + '/');
  await pub.waitForSelector('[data-testid="latest-published"]');
  await pub.waitForTimeout(300);
  await pub.screenshot({ path: path.join(OUT, 'mobile-home.png') });
  await pub.setViewportSize({ width: 1366, height: 900 });
  await pub.screenshot({ path: path.join(OUT, 'desktop-home.png') });

  // ---------------- LOW-FPS DEVICE: no card animations / hover effects ----------------
  const slowCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const slow = await slowCtx.newPage();
  await slow.route(/images\.unsplash\.com|i\.ytimg\.com|fonts\.g|open-meteo|youtube/, (r) => r.abort());
  await slow.addInitScript(() => sessionStorage.setItem('soar-low-perf', 'fps'));
  await slow.goto(BASE + '/');
  await slow.waitForSelector('[data-testid="latest-published"] .latest-card');
  await slow.waitForTimeout(400);
  const slowState = await slow.evaluate(() => ({
    low: document.documentElement.classList.contains('low-perf'),
    waiting: document.querySelectorAll('.anim-wait, .anim-entering').length,
    card: getComputedStyle(document.querySelector('.latest-card')).transitionDuration,
  }));
  ok('Low-FPS device: html.low-perf set, no card entrance animations, no hover transitions', slowState.low && slowState.waiting === 0 && /^0s(, 0s)*$/.test(slowState.card), JSON.stringify(slowState));
  await slowCtx.close();

  // ---------------- ADVERTISEMENTS ----------------
  await page.click('a[href="/admin/ads"]');
  await page.waitForSelector('[data-testid="admin-ads"]');
  const addAd = async (title, type, placement, link) => {
    await page.click('[data-testid="crud-new"]');
    await clearToasts();
    await page.setInputFiles('[data-testid="f-image_url-input"]', pngPath);
    await toast();
    await page.selectOption('#f-ad_type', type);
    await page.selectOption('#f-placement', placement);
    await page.fill('#f-title_en', title);
    await page.fill('#f-title_hi', title + ' हिं');
    await page.fill('#f-advertiser', title + ' Store');
    if (link) await page.fill('#f-link_url', link);
    else await page.fill('#f-phone', '+91 93899 25581');
    await clearToasts();
    await page.click('[data-testid="crud-save"]');
    return toast();
  };
  ok('Ad without image is rejected', await (async () => {
    await page.click('[data-testid="crud-new"]');
    await page.fill('#f-title_en', 'No image');
    await clearToasts();
    await page.click('[data-testid="crud-save"]');
    await toast();
    const t = await page.textContent('[data-testid="crud-form"]');
    await page.click('[data-testid="crud-form"] button:has-text("Cancel")');
    return t.includes('Please upload an image');
  })());
  ok('Paid ad (popup + banner) saves', (await addAd('Ad One', 'paid', 'both', 'https://example.com/one')).includes('saved'));
  ok('Area ad (popup only) saves', (await addAd('Ad Two', 'area', 'popup', '')).includes('saved'));
  await page.waitForSelector('tr:has-text("Ad Two")');
  ok('Ads listed as Live', (await page.$$eval('[data-testid="ad-status"]', (e) => e.map((x) => x.textContent))).filter((x) => x === 'Live').length === 2);
  const addSlide = async (i, title, phone, wa, link) => {
    await page.click('[data-testid="crud-new"]');
    await clearToasts();
    await page.setInputFiles('[data-testid="f-image_url-input"]', slidePaths[i]);
    await toast();
    await page.selectOption('#f-placement', 'none');
    await page.check('#f-top_slider');
    await page.fill('#f-title_en', title);
    await page.fill('#f-advertiser', title);
    await page.fill('#f-phone', phone);
    if (wa) await page.fill('#f-whatsapp', wa);
    if (link) await page.fill('#f-link_url', link);
    await page.fill('#f-sort_order', String(i + 1));
    await clearToasts();
    await page.click('[data-testid="crud-save"]');
    return toast();
  };
  await page.click('[data-testid="crud-new"]');
  await page.selectOption('#f-placement', 'none');
  await page.fill('#f-phone', 'call me');
  await page.click('[data-testid="crud-save"]');
  const adErr = await page.textContent('[data-testid="crud-form"]');
  ok('Ad form: "top slider only" needs the slider tick, phone must be valid', adErr.includes('Pick at least one place') && adErr.includes('Enter a valid phone number'));
  await page.click('[data-testid="crud-form"] button:has-text("Cancel")');
  ok('Slider ad 1 saves', (await addSlide(0, 'Zorko Pithoragarh', '+91 98765 43210', '+91 91234 56789', 'https://example.com/zorko')).includes('saved'));
  ok('Slider ad 2 saves', (await addSlide(1, 'Himalaya Sweets', '+91 98765 11111', '', '')).includes('saved'));
  ok('Slider ad 3 saves', (await addSlide(2, 'Kumaon Mobile Store', '+91 98765 22222', '', '')).includes('saved'));
  ok('Admin list marks slider ads', (await page.$$('[data-testid="ad-slider-badge"]')).length === 3);

  await page.click('a[href="/admin/settings"]');
  await page.waitForSelector('[data-testid="settings-form"]');
  ok('Ad settings present (phone prefilled)', (await page.inputValue('#f-adPhone')) === '+91 93899 25581');

  const adCtx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const ap = await adCtx.newPage();
  await ap.route(/images\.unsplash\.com|i\.ytimg\.com|fonts\.g|open-meteo|youtube/, (r) => r.abort());
  await ap.addInitScript(() => localStorage.setItem('soar-lang', 'en'));
  await ap.goto(BASE + '/');
  await ap.waitForSelector('[data-testid="latest-published"]');
  await ap.waitForSelector('[data-testid="top-ad-slider"] img');
  ok('Top slider replaces the header ad, 3 slides, "Sponsored" tag', (await ap.$$('[data-testid="top-ad-slide"]')).length === 3 && (await ap.textContent('[data-testid="top-ad-slider"]')).includes('Sponsored') && (await ap.$('[data-testid="ad-slot-home-header"]')) === null);
  const tf = () => ap.$eval('.top-ad-track', (el) => el.style.transform);
  const t0 = await tf();
  await ap.waitForTimeout(3400);
  const t1 = await tf();
  ok('Slider moves to the next ad after 3 seconds', /^translateX\(-?0%\)$/.test(t0) && t1 === 'translateX(-100%)', `${t0} → ${t1}`);
  await ap.mouse.move(5, 5);
  await ap.click('[data-testid="top-ad-next"]');
  ok('Arrows change the slide', (await tf()) === 'translateX(-200%)');
  ok('First slide has a "Visit" button to the website', (await ap.$$eval('[data-testid="top-ad-visit"]', (els) => els.map((e) => e.getAttribute('href'))))[0] === '/api/ads/3/go');
  await ap.screenshot({ path: path.join(OUT, 'desktop-top-slider.png'), clip: { x: 0, y: 0, width: 1280, height: 520 } });
  await ap.click('[data-testid="top-ad-slide"]:nth-child(3) .top-ad-media');
  await ap.waitForSelector('[data-testid="ad-contact-sheet"]');
  ok('Tapping a slide opens Call + WhatsApp for that advertiser', (await ap.textContent('[data-testid="ad-sheet-title"]')).includes('Kumaon Mobile Store') && (await ap.getAttribute('[data-testid="ad-sheet-call"]', 'href')) === 'tel:+919876522222' && (await ap.getAttribute('[data-testid="ad-sheet-whatsapp"]', 'href')).startsWith('https://wa.me/919876522222'));
  await ap.screenshot({ path: path.join(OUT, 'desktop-ad-contact-sheet.png') });
  await ap.click('[data-testid="ad-sheet-call"]').catch(() => {});
  await ap.waitForTimeout(500);
  await ap.keyboard.press('Escape');
  await ap.locator('[data-testid="ad-slot-home-1"]').scrollIntoViewIfNeeded();
  ok('Banner slots still show banner ads', !!(await ap.$('[data-testid="ad-slot-home-1"] img')));
  await ap.evaluate(() => window.scrollTo(0, 0));
  ok('No popup on first page load', (await ap.$('[data-testid="ad-popup"]')) === null);
  const titles = [];
  const navAndRead = async (sel) => {
    await ap.click(sel);
    await ap.waitForSelector('[data-testid="ad-popup"]');
    titles.push(await ap.textContent('[data-testid="ad-popup-title"]'));
  };
  await navAndRead('[data-testid="latest-published"] .latest-card-title a');
  ok('Popup ad appears when opening a news story (newest ad first, same order as admin list)', titles[0] === 'Ad Two', titles[0]);
  ok('Popup shows 5-second countdown', (await ap.textContent('[data-testid="ad-timer"]')).includes('5'));
  await ap.click('[data-testid="ad-close"]');
  ok('X closes the popup', (await ap.$('[data-testid="ad-popup"]')) === null);
  await navAndRead('a.nav-item-link[href="/pithoragarh"]');
  await ap.click('[data-testid="ad-close"]');
  await navAndRead('a.nav-item-link[href="/category/national"]');
  ok('Ads rotate 1 by 1 and loop (Two → One → Two)', titles.join(',') === 'Ad Two,Ad One,Ad Two', titles.join(','));
  await ap.waitForTimeout(5800);
  ok('Popup closes automatically after 5 seconds', (await ap.$('[data-testid="ad-popup"]')) === null);
  const go = await ap.request.get(BASE + '/api/ads/1/go', { maxRedirects: 0 });
  ok('Ad click redirects to advertiser link', go.status() === 302 && go.headers().location === 'https://example.com/one');
  await ap.goto(BASE + '/aaj-ka-vichar');
  await ap.waitForSelector('[data-testid="quotes-archive"] .quote-card');
  ok('आज का विचार page with previous thoughts', (await ap.$$('[data-testid="quotes-archive"] .quote-card')).length >= 3);
  const firstSlug = await ap.evaluate(async () => (await (await fetch('/api/articles?limit=1')).json()).items[0].slug);
  const share = await ap.request.get(BASE + '/api/share/' + encodeURIComponent(firstSlug), { maxRedirects: 0 });
  ok('Share link has Open Graph preview tags', (await share.text()).includes('og:image'));
  await ap.setViewportSize({ width: 390, height: 844 });
  await ap.goto(BASE + '/');
  await ap.waitForSelector('[data-testid="top-ad-slider"] img');
  await ap.waitForTimeout(500);
  await ap.screenshot({ path: path.join(OUT, 'mobile-top-slider.png') });
  await ap.click('[data-testid="top-ad-slide"]:nth-child(1) .top-ad-media');
  await ap.waitForSelector('[data-testid="ad-contact-sheet"]');
  await ap.waitForTimeout(300);
  ok('Mobile: slide tap shows Call, WhatsApp and Visit website', !!(await ap.$('[data-testid="ad-sheet-call"]')) && (await ap.getAttribute('[data-testid="ad-sheet-whatsapp"]', 'href')).startsWith('https://wa.me/919123456789') && !!(await ap.$('[data-testid="ad-sheet-visit"]')));
  await ap.screenshot({ path: path.join(OUT, 'mobile-ad-contact-sheet.png') });
  await ap.click('[data-testid="ad-sheet-close"]');
  await ap.locator('#paryatan').scrollIntoViewIfNeeded();
  ok('पर्यटन section shows the temple story', (await ap.textContent('[data-testid="home-mandir"]')).includes('Patal Bhuvaneshwar'));
  await ap.waitForTimeout(600);
  await ap.locator('#paryatan').screenshot({ path: path.join(OUT, 'mobile-paryatan.png') });
  await ap.goto(BASE + '/paryatan');
  await ap.waitForSelector('[data-testid="tourism-chips"]');
  ok('/paryatan page lists tourism stories', (await ap.textContent('main')).includes('Patal Bhuvaneshwar'));
  await ap.goto(BASE + '/');
  await ap.waitForSelector('[data-testid="latest-published"]');
  await ap.click('[data-testid="latest-published"] .latest-card-title a');
  await ap.waitForSelector('[data-testid="ad-popup"]');
  await ap.waitForTimeout(700);
  await ap.screenshot({ path: path.join(OUT, 'mobile-ad-popup.png') });
  await ap.click('[data-testid="ad-close"]');
  await ap.goto(BASE + '/');
  await ap.waitForSelector('[data-testid="quote-widget"]');
  await ap.locator('[data-testid="quote-widget"]').scrollIntoViewIfNeeded();
  await ap.waitForTimeout(900);
  await ap.screenshot({ path: path.join(OUT, 'mobile-quote-latest.png') });
  await adCtx.close();

  await page.click('a[href="/admin/ads"]');
  await page.waitForSelector('tr:has-text("Ad One")');
  ok('Ad click counted in admin', (await page.locator('tr', { hasText: 'Ad One' }).locator('td').nth(6).textContent()).trim() === '1');
  ok('Slider Call tap counted in admin', (await page.locator('tr', { hasText: 'Kumaon Mobile Store' }).locator('td').nth(6).textContent()).trim() === '1');

  // delete flows
  await page.click('a[href="/admin/videos"]');
  await page.waitForSelector('text=Me at the zoo');
  page.once('dialog', (d) => d.accept());
  await clearToasts();
  await page.locator('tr', { hasText: 'Me at the zoo' }).locator('button[title=Delete]').click();
  ok('Delete works', (await toast()).includes('Deleted'));
  await page.waitForTimeout(300);
  ok('Deleted item gone after reload', !(await page.content()).includes('Me at the zoo'));

  // ---------------- UAT: every admin "Save" shows on the website instantly (no reload) ----------------
  const live = await ctx.newPage();
  live.on('pageerror', (e) => errors.push(`live: ${e.message}`));
  await live.route(/images\.unsplash\.com|i\.ytimg\.com|fonts\.g|open-meteo|youtube/, (r) => r.abort());
  await live.addInitScript(() => localStorage.setItem('soar-lang', 'hi')); // check the Hindi (default) view
  await live.goto(BASE + '/');
  await live.waitForSelector('#pithoragarh');
  await live.evaluate(() => { window.__sameDocument = true; });
  const stillSameDocument = async () => live.evaluate(() => window.__sameDocument === true);
  const liveWait = async (fn, arg) => {
    const t0 = Date.now();
    try {
      await live.waitForFunction(fn, arg, { timeout: 6000 });
      return Date.now() - t0;
    } catch (e) {
      return -1;
    }
  };
  const tickerText = () => (document.querySelector('.topbar-ticker') || { textContent: '' }).textContent;

  // 1) Settings: site name, a renamed menu item + section title, and a homepage section switched off
  await page.click('a[href="/admin/settings"]');
  await page.waitForSelector('[data-testid="labels-editor"]');
  ok('Settings has a "Menu & section titles" editor', (await page.$$('[data-testid^="label-"]')).length >= 40);
  await page.fill('#f-siteNameHi', 'सोर समाचार लाइव');
  await page.fill('[data-testid="label-nav_home-hi"]', 'मुखपृष्ठ');
  await page.fill('[data-testid="label-latestPublished-hi"]', 'अभी अभी प्रकाशित');
  await page.uncheck('#f-showQuote');
  await clearToasts();
  await page.click('[data-testid="settings-save"]');
  ok('UAT: settings save', (await toast()).includes('saved'));
  let ms = await liveWait(() => (document.querySelector('.brand-name') || {}).textContent === 'सोर समाचार लाइव');
  ok('UAT: new site name appears on the open website without reload', ms >= 0, `${ms} ms`);
  ms = await liveWait(() => [...document.querySelectorAll('.nav-item-link')].some((a) => a.textContent.trim() === 'मुखपृष्ठ'));
  ok('UAT: renamed menu item appears instantly', ms >= 0, `${ms} ms`);
  ms = await liveWait(() => (document.querySelector('[data-testid="latest-published"] .latest-title') || {}).textContent === 'अभी अभी प्रकाशित');
  ok('UAT: renamed section title appears instantly', ms >= 0, `${ms} ms`);
  ms = await liveWait(() => !document.querySelector('[data-testid="quote-widget"]'));
  ok('UAT: switched-off homepage section disappears instantly', ms >= 0, `${ms} ms`);

  // 2) Article edit: the story card on the open homepage changes
  await page.click('a[href="/admin/articles"]');
  await page.locator('tr', { hasText: 'New bridge opened in Bageshwar' }).locator('button[title=Edit]').click();
  await page.waitForSelector('#f-content_hi');
  await page.fill('#f-title_hi', 'बागेश्वर में नया पुल खुला – लाइव');
  await clearToasts();
  await page.click('[data-testid="crud-save"]');
  ok('UAT: article edit saves', (await toast()).includes('saved'));
  ms = await liveWait(() => document.body.textContent.includes('बागेश्वर में नया पुल खुला – लाइव'));
  ok('UAT: edited headline appears on the open homepage instantly', ms >= 0, `${ms} ms`);

  // 3) Breaking news add + delete
  await page.click('a[href="/admin/breaking"]');
  await page.waitForSelector('[data-testid="admin-breaking"]');
  await page.click('[data-testid="crud-new"]');
  await page.fill('#f-text_hi', 'लाइव ब्रेकिंग: यूएटी जाँच');
  await page.fill('#f-text_en', 'LIVE breaking: UAT check');
  await page.fill('#f-sort_order', '-5');
  await clearToasts();
  await page.click('[data-testid="crud-save"]');
  ok('UAT: breaking news saves', (await toast()).includes('saved'));
  ms = await liveWait(`(${tickerText})().includes('लाइव ब्रेकिंग: यूएटी जाँच')`);
  ok('UAT: new breaking news scrolls on the open website instantly', ms >= 0, `${ms} ms`);
  page.once('dialog', (d) => d.accept());
  await clearToasts();
  await page.locator('tr', { hasText: 'LIVE breaking: UAT check' }).locator('button[title=Delete]').click();
  ok('UAT: breaking news delete', (await toast()).includes('Deleted'));
  ms = await liveWait(`!(${tickerText})().includes('लाइव ब्रेकिंग')`);
  ok('UAT: deleted breaking news disappears instantly', ms >= 0, `${ms} ms`);

  // 4) Advertisements switched off: they leave the open website
  await page.click('a[href="/admin/settings"]');
  await page.waitForSelector('[data-testid="labels-editor"]');
  await page.uncheck('#f-adsEnabled');
  await clearToasts();
  await page.click('[data-testid="settings-save"]');
  ok('UAT: ads switched off', (await toast()).includes('saved'));
  ms = await liveWait(() => !document.querySelector('[data-testid="top-ad-slider"], [data-testid^="ad-slot-"]'));
  ok('UAT: advertisements disappear from the open website instantly', ms >= 0, `${ms} ms`);

  ok('UAT: the open website never reloaded (live updates in place)', await stillSameDocument());

  // 5) A brand-new visitor (separate browser) sees the changes straight away too (no stale CDN cache)
  const visitor = await browser.newContext();
  const vp = await visitor.newPage();
  await vp.route(/images\.unsplash\.com|i\.ytimg\.com|fonts\.g|open-meteo|youtube/, (r) => r.abort());
  await vp.goto(BASE + '/');
  await vp.waitForSelector('#pithoragarh');
  ok('UAT: new visitor sees the new site name and headline', (await vp.textContent('.brand-name')) === 'सोर समाचार लाइव' && (await vp.content()).includes('बागेश्वर में नया पुल खुला – लाइव'));
  await visitor.close();

  // restore
  await page.fill('#f-siteNameHi', 'सोर समाचार');
  await page.fill('[data-testid="label-nav_home-hi"]', '');
  await page.fill('[data-testid="label-latestPublished-hi"]', '');
  await page.check('#f-showQuote');
  await page.check('#f-adsEnabled');
  await clearToasts();
  await page.click('[data-testid="settings-save"]');
  ok('UAT: settings restored', (await toast()).includes('saved'));
  ms = await liveWait(() => (document.querySelector('.brand-name') || {}).textContent === 'सोर समाचार' && !!document.querySelector('[data-testid="quote-widget"]'));
  ok('UAT: restored settings show instantly as well', ms >= 0, `${ms} ms`);
  // Smooth scrolling (Lenis) is active on the public site, never in the admin panel
  await live.waitForFunction(() => document.documentElement.classList.contains('lenis'), null, { timeout: 5000 }).catch(() => {});
  ok('Lenis smooth scroll runs on the public site', await live.evaluate(() => document.documentElement.classList.contains('lenis')));
  ok('Lenis is not used in the admin panel', !(await page.evaluate(() => document.documentElement.classList.contains('lenis'))));
  await live.close();

  // Update / Reset Password section
  await page.click('a[href="/admin/password"]');
  await page.waitForSelector('[data-testid="password-status"]');
  ok('Password page shows default-password warning', (await page.textContent('[data-testid="password-status"]')).includes('DEFAULT'));
  await page.fill('#pw-current', PASSWORD);
  await page.fill('#pw-new', 'Fresh#Pass2026');
  await page.fill('#pw-confirm', 'Mismatch#1');
  ok('Mismatched confirm disables update', await page.isDisabled('[data-testid="pw-update"]'));
  await page.fill('#pw-confirm', 'Fresh#Pass2026');
  await clearToasts();
  await page.click('[data-testid="pw-update"]');
  ok('Update password saves', (await toast()).includes('Password updated'));
  await page.waitForSelector('[data-testid="password-status"]:has-text("Custom password")');
  ok('Status shows custom password', true);
  const relog = await browser.newContext();
  const rp = await relog.newPage();
  await rp.goto(BASE + '/admin');
  await rp.fill('#login-user', USERNAME);
  await rp.fill('#login-pass', PASSWORD);
  await rp.click('[data-testid="admin-login"] button[type=submit]');
  await rp.waitForSelector('.alert-danger');
  ok('Old password rejected after update', true);
  await rp.fill('#login-pass', 'Fresh#Pass2026');
  await rp.click('[data-testid="admin-login"] button[type=submit]');
  await rp.waitForSelector('[data-testid="admin-dashboard"]');
  ok('New password works', true);
  await relog.close();
  await page.fill('#pw-reset-current', 'wrong');
  page.once('dialog', (d) => d.accept());
  await clearToasts();
  await page.click('[data-testid="pw-reset"]');
  ok('Reset rejects wrong current password', (await toast()).includes('incorrect'));
  await page.fill('#pw-reset-current', 'Fresh#Pass2026');
  page.once('dialog', (d) => d.accept());
  await clearToasts();
  await page.click('[data-testid="pw-reset"]');
  ok('Reset password works', (await toast()).includes('reset to default'));
  await page.waitForSelector('[data-testid="admin-login"]');
  ok('Reset signs admin out', true);
  await page.click('text=Forgot password?');
  ok('Login page has forgot-password help', await page.isVisible('[data-testid="forgot-help"]'));
  await page.fill('#login-user', USERNAME);
  await page.fill('#login-pass', PASSWORD);
  await page.click('[data-testid="admin-login"] button[type=submit]');
  await page.waitForSelector('[data-testid="password-status"]:has-text("DEFAULT")');
  ok('Default login works again after reset (back on password page)', true);

  // logout
  await page.click('[data-testid="admin-logout"]');
  await page.waitForSelector('[data-testid="admin-login"]');
  ok('Logout returns to login', true);

  ok('No uncaught page errors', errors.length === 0, errors.join(' | '));
  await browser.close();
  const failed = results.filter((r) => !r.pass);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  process.exit(failed.length ? 1 : 0);
})().catch((e) => {
  console.error('E2E crashed:', e);
  process.exit(2);
});

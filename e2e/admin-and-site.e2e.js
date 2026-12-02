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
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // block slow third-party hosts the container can't reach
  await page.route(/images\.unsplash\.com|i\.ytimg\.com|fonts\.g|open-meteo|youtube/, (r) => r.abort());

  // ---------------- PUBLIC HOME ----------------
  await page.goto(BASE + '/');
  await page.waitForSelector('[data-testid="hero-main"]');
  ok('Default language is Hindi', (await page.getAttribute('html', 'lang')) === 'hi' && (await page.getAttribute('[data-testid="language-toggle"]', 'aria-checked')) === 'true');
  ok('Hindi default: ticker "ब्रेकिंग न्यूज़" + byline "सोर समाचार डेस्क"', (await page.textContent('.topbar-ticker-label')).includes('ब्रेकिंग न्यूज़') && (await page.textContent('[data-testid="hero-main"]')).includes('सोर समाचार डेस्क'));
  await page.click('[data-testid="language-toggle"]');
  ok('Toggle switches to English', (await page.getAttribute('html', 'lang')) === 'en');
  ok('Top strip label is "Breaking News"', (await page.textContent('.topbar-ticker-label')).includes('Breaking News'));
  ok('No "News Buzz"/"BUZZ" text anywhere', !(await page.content()).match(/News Buzz|BUZZ|न्यूज़ बज़/));
  ok('Home ticker label is "Breaking News"', (await page.textContent('[data-testid="breaking-ticker"]')).includes('Breaking News'));
  ok('Bottom floating breaking bar removed', (await page.$('.floating-breaking-bar')) === null);
  const imgBox = await page.locator('.hero-main-img').boundingBox();
  const titleBox = await page.locator('.hero-main-title').boundingBox();
  ok('Hero headline is NOT drawn on the image (sits below it)', titleBox.y >= imgBox.y + imgBox.height - 1, `img bottom ${Math.round(imgBox.y + imgBox.height)} title top ${Math.round(titleBox.y)}`);
  ok('Hero byline shows "Soar Samachar Desk"', (await page.textContent('[data-testid="hero-main"]')).includes('Soar Samachar Desk'));
  ok('Tagline (EN) in header', (await page.textContent('.brand-tagline')).length > 3);
  ok('Facebook card links to page', (await page.getAttribute('[data-testid="facebook-link"]', 'href')) === 'https://www.facebook.com/share/1AV4tkUGCB/');
  ok('YouTube subscribe card present', (await page.getAttribute('[data-testid="youtube-link"]', 'href')).includes('youtube.com'));
  ok('Blood donor highlight on homepage', await page.isVisible('[data-testid="blood-highlight"]'));
  ok('Weather section on homepage', await page.isVisible('[data-testid="weather-widget"]'));
  ok('"Most Read" section removed', !(await page.content()).match(/Most Read|सबसे ज़्यादा पढ़ी गई/) && (await page.$('.trending-list')) === null);
  ok('आज का विचार is a standalone section (not in sidebar)', await page.$eval('[data-testid="quote-widget"]', (el) => !el.closest('aside')));
  ok('"Latest Published" grid present', (await page.textContent('[data-testid="latest-published"]')).includes('Latest Published') || (await page.textContent('[data-testid="latest-published"]')).includes('ताज़ा प्रकाशित'));
  const strip = await page.textContent('[data-testid="ad-contact"]');
  ok('Advertisement contact strip with +91 93899 25581', strip.includes('+91 93899 25581'), strip);
  ok('Empty ad slot invites advertisers', (await page.getAttribute('[data-testid="ad-slot-home-top"]', 'href')) === 'tel:+919389925581');
  await page.locator('#national').scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200);
  const animStates = await page.$$eval('#national .news-card', (els) => els.map((e) => e.className));
  ok('Cards get the motion system and finish their entrance animation', animStates.length > 0 && animStates.every((c) => c.includes('anim-card') && c.includes('anim-in')), animStates.join(' | '));
  await page.evaluate(() => window.scrollTo(0, 0));
  ok('Thought of the day on homepage', await page.isVisible('[data-testid="quote-widget"]'));
  ok('Soar Special section shows 4 shows', (await page.$$('#soar-special [data-testid="show-card"]')).length === 4);
  ok('Uttarakhand & Pithoragarh sections exist', (await page.$('#uttarakhand')) && (await page.$('#pithoragarh')));
  const navText = await page.textContent('.nav-links');
  ok('Main menu items', ['Home', 'National', 'Uttarakhand', 'Pithoragarh', 'Your Pen', 'Explainer', 'Soar Special'].every((x) => navText.includes(x)), navText);

  // Uttarakhand dropdown → 12 districts
  await page.click('.nav-dd:nth-of-type(1) .nav-dd-caret');
  const ddItems = await page.$$eval('.nav-dd-menu .nav-dd-grid a', (a) => a.map((x) => x.textContent));
  ok('Uttarakhand menu lists 12 districts (no Pithoragarh)', ddItems.length === 12 && !ddItems.includes('Pithoragarh'), ddItems.join(', '));
  await page.click('.nav-dd-menu a[href="/uttarakhand/almora"]');
  await page.waitForSelector('h1.section-head-title');
  ok('District page /uttarakhand/almora loads', (await page.textContent('h1')).includes('Almora'));
  ok('District page shows Almora story', (await page.$$('.news-card')).length >= 1);

  await page.goto(BASE + '/');
  await page.waitForSelector('[data-testid="hero-main"]');
  await page.locator('.nav-dd').nth(1).locator('.nav-dd-caret').click();
  const showsDd = await page.$$eval('.nav-dd-menu a', (a) => a.map((x) => x.textContent.trim()));
  ok('Soar Special menu lists the 4 shows', ['The Social Desk', 'Wardat', 'Siyasatnama', 'Dewal (Folk Tales)'].every((s) => showsDd.includes(s)), showsDd.join(', '));
  await page.keyboard.press('Escape');

  // Language toggle
  await page.click('[data-testid="language-toggle"]');
  ok('Toggle switches back to Hindi', (await page.getAttribute('html', 'lang')) === 'hi' && (await page.textContent('.nav-links')).includes('उत्तराखंड'));
  ok('Hindi byline "सोर समाचार डेस्क"', (await page.textContent('[data-testid="hero-main"]')).includes('सोर समाचार डेस्क'));
  ok('Hindi ticker label "ब्रेकिंग न्यूज़"', (await page.textContent('.topbar-ticker-label')).includes('ब्रेकिंग न्यूज़'));
  await page.reload();
  await page.waitForSelector('[data-testid="hero-main"]');
  ok('Language choice persists after reload', (await page.getAttribute('html', 'lang')) === 'hi');
  await page.click('[data-testid="language-toggle"]');

  // Article page
  await page.click('.hero-main-title a');
  await page.waitForSelector('.article-title');
  ok('Article page byline "Soar Samachar Desk"', (await page.textContent('.article-meta')).includes('Soar Samachar Desk'));
  ok('Article URL is a clean slug', /\/news\/[a-z0-9-]+$/.test(page.url()), page.url());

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
  ok('Article editor has NO image-URL text box (upload only)', (await page.$$('[data-testid="crud-form"] input[type=url], [data-testid="crud-form"] input[placeholder*="http" i]')).length === 0);
  await page.selectOption('#f-category', 'uttarakhand');
  await page.selectOption('#f-district', 'bageshwar');
  await page.fill('#f-title_hi', 'बागेश्वर में नया पुल तैयार');
  await page.fill('#f-title_en', 'New bridge ready in Bageshwar');
  await page.fill('#f-summary_en', 'A new bridge connects villages.');
  await page.fill('#f-content_en', 'Para one.\n\nPara two.');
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

  // Settings
  await page.click('a[href="/admin/settings"]');
  await page.waitForSelector('[data-testid="settings-form"]');
  ok('Settings has Facebook link prefilled', (await page.inputValue('#f-facebookUrl')) === 'https://www.facebook.com/share/1AV4tkUGCB/');
  await page.fill('#f-taglineEn', 'Only the News That Is True!');
  await page.fill('#f-bloodHelpline', '+91 99999 00000');
  await clearToasts();
  await page.click('[data-testid="settings-save"]');
  ok('Settings save', (await toast()).includes('saved'));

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
  await pub.waitForSelector('[data-testid="hero-main"]');
  ok('New featured article is homepage lead', (await pub.textContent('.hero-main-title')).includes('New bridge opened in Bageshwar'));
  ok('Breaking ticker shows new item', (await pub.textContent('.topbar-ticker')).includes('BREAKING: Bageshwar bridge opened'));
  const tickHref = await pub.getAttribute('.topbar-ticker-link:has-text("Bageshwar bridge")', 'href');
  ok('Breaking item opens linked story', tickHref && tickHref.startsWith('/news/new-bridge'), tickHref);
  ok('Pinned quote shown', (await pub.textContent('[data-testid="quote-widget"]')).includes('Test quote of the day'));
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
  await pub.waitForSelector('[data-testid="hero-main"]');
  await pub.waitForTimeout(300);
  await pub.screenshot({ path: path.join(OUT, 'mobile-home.png') });
  await pub.setViewportSize({ width: 1366, height: 900 });
  await pub.screenshot({ path: path.join(OUT, 'desktop-home.png') });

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
    const t = await toast();
    await page.click('[data-testid="crud-form"] button:has-text("Cancel")');
    return t.toLowerCase().includes('upload');
  })());
  ok('Paid ad (popup + banner) saves', (await addAd('Ad One', 'paid', 'both', 'https://example.com/one')).includes('saved'));
  ok('Area ad (popup only) saves', (await addAd('Ad Two', 'area', 'popup', '')).includes('saved'));
  await page.waitForSelector('tr:has-text("Ad Two")');
  ok('Ads listed as Live', (await page.$$eval('[data-testid="ad-status"]', (e) => e.map((x) => x.textContent))).filter((x) => x === 'Live').length === 2);

  await page.click('a[href="/admin/settings"]');
  await page.waitForSelector('[data-testid="settings-form"]');
  ok('Ad settings present (phone prefilled)', (await page.inputValue('#f-adPhone')) === '+91 93899 25581');

  const adCtx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const ap = await adCtx.newPage();
  await ap.route(/images\.unsplash\.com|i\.ytimg\.com|fonts\.g|open-meteo|youtube/, (r) => r.abort());
  await ap.addInitScript(() => localStorage.setItem('soar-lang', 'en'));
  await ap.goto(BASE + '/');
  await ap.waitForSelector('[data-testid="hero-main"]');
  await ap.waitForSelector('[data-testid="ad-slot-home-top"] img');
  ok('Banner slot shows the banner ad', (await ap.getAttribute('[data-testid="ad-slot-home-top"]', 'href')).startsWith('/api/ads/'));
  ok('No popup on first page load', (await ap.$('[data-testid="ad-popup"]')) === null);
  const titles = [];
  const navAndRead = async (sel) => {
    await ap.click(sel);
    await ap.waitForSelector('[data-testid="ad-popup"]');
    titles.push(await ap.textContent('[data-testid="ad-popup-title"]'));
  };
  await navAndRead('[data-testid="hero-main"] .hero-main-title a');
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
  await ap.waitForSelector('[data-testid="hero-main"]');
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

  // delete flows
  await page.click('a[href="/admin/videos"]');
  await page.waitForSelector('text=Me at the zoo');
  page.once('dialog', (d) => d.accept());
  await clearToasts();
  await page.locator('tr', { hasText: 'Me at the zoo' }).locator('button[title=Delete]').click();
  ok('Delete works', (await toast()).includes('Deleted'));
  await page.waitForTimeout(300);
  ok('Deleted item gone after reload', !(await page.content()).includes('Me at the zoo'));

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

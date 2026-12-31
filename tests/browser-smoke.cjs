// Optional local browser smoke test: Playwright + Chromium, no live credentials.
// Run: node tests/browser-smoke.cjs
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const date = '2027-01-03';
const day = { moon: 'Libra', ph: '', c: 2, gz: '甲子', rok: '大安', tags: [],
  sm: 11, hits: [['Moon', 'trine', 'Mars', 1]], t: 0 };
const keys = ['2027-01-02', date, '2027-01-04'];
const almanac = {
  NAT: [10,40,60,80,100,120,140], DATA: { asc: 0 },
  SEALS: Object.fromEntries(keys.map(k => [k, [0,80,90,100,110,120,130,0,60,70,80,90,100,110,1,80]])),
  D: Object.fromEntries(keys.map(k => [k, day])),
  ARCS: [], CH: [['Fixture chapter', '2027-01-01', '2027-01-20', 'Fixture theme', 'Sample', '', '', 'Sample question']],
  TEXTS: ['Legacy-only fixture sentence.'], SLOW: {}, PILLARS: [['Year', ['甲','子']]],
  TOWARDS: {}, GOD: {'甲': ['x','sample relation','sample explanation']},
  CLASH: {}, JOIN: {}, RISING: 'Aries', STAR: 'Sample star',
};
const reading = {
  headline: 'Notice what an ordinary conversation brings to light.',
  reading: 'One small exchange may show you a familiar subject from a new angle. There is no need to make an event of it. Listen for the question that surprises you.',
  watch: 'A conversation that moves to an unexpected subject.',
  ritual: 'Write one word on a piece of paper.',
  evidenceIds: ['contact-1', 'moon'],
};
const types = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.webmanifest': 'application/manifest+json' };
let relayCalls = 0, prompts = [];
const server = http.createServer(async (req, res) => {
  if (req.url === '/api/reading') {
    const parts = [];
    for await (const chunk of req) parts.push(chunk);
    prompts.push(JSON.parse(Buffer.concat(parts).toString()).prompt);
    relayCalls++;
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ text: relayCalls === 1 ? 'malformed reply' : JSON.stringify(reading) }));
  }
  const p = path.resolve(root, '.' + (req.url === '/' ? '/index.html' : req.url.split('?')[0]));
  if (!p.startsWith(root + path.sep) || !fs.existsSync(p) || !fs.statSync(p).isFile()) {
    res.writeHead(404); return res.end();
  }
  res.setHeader('Content-Type', types[path.extname(p)] || 'application/octet-stream');
  fs.createReadStream(p).pipe(res);
});

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: ['--no-sandbox'] });
    const origin = 'http://127.0.0.1:' + server.address().port;
    const errors = [];
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce', timezoneId: 'Asia/Tokyo' });
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
    await context.addInitScript(({ almanac, origin }) => {
      if (!localStorage.getItem('ura-almanac')) localStorage.setItem('ura-almanac', JSON.stringify(almanac));
      if (!localStorage.getItem('ura-settings')) localStorage.setItem('ura-settings', JSON.stringify({ relay: origin + '/api/reading', word: 'synthetic-placeholder' }));
      if (!localStorage.getItem('ura-life')) localStorage.setItem('ura-life', JSON.stringify({ life: 'Enjoys creative work.' }));
    }, { almanac, origin });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.clock.install({ time: new Date('2027-01-03T02:00:00Z') });
    await page.goto(origin);
    await page.locator('#msg').getByText('waiting.', {exact: true}).waitFor();
    await page.locator('#line').click();
    await page.getByText('Personal context for this reading', {exact: true}).click();
    await page.locator('#oracle-situation').fill('Away from my usual routine.');
    await page.locator('#ask').click();
    await page.locator('#rd').getByText(reading.headline, {exact: true}).waitFor();
    assert.equal(relayCalls, 2, 'malformed structured reply is repaired only once');
    assert.ok(prompts.every(p => !p.includes('Legacy-only fixture sentence.')));
    assert.match(prompts[0], /Enjoys creative work/);
    assert.match(prompts[0], /"knownSituation":"Away from my usual routine\."/);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('ura-oracle-situation')).text), 'Away from my usual routine.');
    assert.equal(await page.locator('#ask').count(), 0, 'revealed reading cannot be regenerated');
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('ura-oracles')));
    assert.equal(stored[date].headline, reading.headline);
    await page.reload();
    await page.waitForFunction(() => document.querySelector('#msg').textContent.includes('ordinary conversation'));
    await page.locator('#line').click();
    await page.locator('#rd').getByText(reading.watch, {exact: true}).waitFor();
    assert.equal(await page.locator('#ask').count(), 0);
    assert.equal(relayCalls, 2);
    await page.locator('#scrim').click({position: {x: 10, y: 10}});
    await page.locator('#pill').click();
    await page.locator('#watch-rating button[data-watch="no"]').click();
    await page.locator('#resonance-rating button[data-v="yes"]').click();
    await page.locator('#ln').fill('The expected conversation did not happen.');
    await page.locator('#ks').click();
    const note = await page.evaluate(() => JSON.parse(localStorage.getItem('ura-days')));
    assert.equal(note[date].said, reading.headline);
    assert.equal(note[date].watch, reading.watch);
    assert.equal(note[date].v, 'yes', 'the reading felt relevant independently of the missed observation');
    assert.equal(note[date].watchOutcome, 'no');
    assert.equal(note[date].oracleRevealedAt, stored[date].revealedAt);
    await page.keyboard.press('ArrowRight');
    await page.locator('#line').click();
    assert.equal(await page.locator('#ask').count(), 0, 'future dates cannot masquerade as a new reading');
    await context.close();

    const manual = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', timezoneId: 'Asia/Tokyo' });
    await manual.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
    await manual.addInitScript(almanac => {
      if (!localStorage.getItem('ura-almanac')) localStorage.setItem('ura-almanac', JSON.stringify(almanac));
    }, almanac);
    const p = await manual.newPage();
    p.on('pageerror', e => errors.push(e.message));
    await p.clock.install({ time: new Date('2027-01-03T02:00:00Z') });
    await p.goto(origin);
    await p.locator('#line').click();
    await p.locator('#ask').click();
    await p.locator('#oracle-paste').fill('not json');
    await p.locator('#oracle-keep').click();
    await p.getByText('The oracle did not return a complete reading. Try again.', {exact: true}).waitFor();
    await p.locator('#oracle-paste').fill(JSON.stringify(reading));
    await p.locator('#oracle-keep').click();
    await p.locator('#rd').getByText(reading.headline, {exact: true}).waitFor();
    assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('ura-oracles'))['2027-01-03'].source), 'manual');
    assert.deepEqual(errors, []);
    console.log('Browser smoke passed: mobile reveal, repair, reload, immutable record, note, future-date guard, manual validation.');
    await manual.close();
  } finally {
    await browser?.close();
    server.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });

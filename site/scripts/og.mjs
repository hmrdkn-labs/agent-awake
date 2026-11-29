#!/usr/bin/env node
// Renders the social images from the BUILT page (site/dist), never from a third-party request.
// Usage: NODE_PATH=~/.cache/agent-awake-pw/node_modules node site/scripts/og.mjs   (run `npm run build` first; run by hand, not from build.sh)
// Writes site/src/og.jpg (1200x630, under 100 KB) and assets/screenshots/social-preview.png (1280x640, GitHub social preview; the owner uploads it).
// The card is scripts/og/template.html filled with the page's own h1, wordmark icon, night chart SVG and agents matrix, styled by the built style.css.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, statSync, existsSync } from 'node:fs';
import { dirname, join, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

const here = dirname(fileURLToPath(import.meta.url));
const site = resolve(here, '..');
const dist = join(site, 'dist');
if (!existsSync(join(dist, 'index.html'))) { console.error('og: run `npm run build` first'); process.exit(1); }
const require = createRequire(join(homedir(), '.cache/agent-awake-pw/package.json'));
const { chromium } = require('playwright');

const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' };
let cardHtml = '';
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path === '/__og.html') { res.setHeader('content-type', 'text/html'); return res.end(cardHtml); }
  const file = join(dist, path === '/' ? 'index.html' : path);
  if (!file.startsWith(dist) || !existsSync(file) || statSync(file).isDirectory()) { res.statusCode = 404; return res.end(); }
  res.setHeader('content-type', MIME[extname(file)] ?? 'application/octet-stream');
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch({ args: ['--use-mock-keychain', '--password-store=basic'] });
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  // nothing leaves the machine
  await page.route((u) => !u.href.startsWith(base), (r) => r.abort());
  await page.goto(base + '/');
  const parts = await page.evaluate(() => ({
    css: document.querySelector('link[rel=stylesheet]').getAttribute('href'),
    icon: document.querySelector('.brand img').getAttribute('src'),
    h1: document.querySelector('h1').innerText.replace(/\s+/g, ' ').trim(),
    chartTitle: document.querySelector('#night .trip-h').textContent.trim(),
    chart: document.querySelector('#night-svg').outerHTML,
    agents: (() => {
      // two half tables without the "Can wait" column; cells keep the page's 48:32 shape so the lines join
      const rows = [...document.querySelectorAll('table.ag tbody tr')].filter((r) => r.querySelector('th[scope=row]'));
      const head = [...document.querySelectorAll('table.ag thead th')].slice(1, 4).map((h) => `<th scope="col">${h.textContent}</th>`).join('');
      const half = (rs) => `<table class="ag"><thead><tr><th scope="col"></th>${head}</tr></thead><tbody>${rs.map((r) => `<tr>${[...r.children].slice(0, 4).map((c) => c.outerHTML).join('')}</tr>`).join('')}</tbody></table>`;
      const n = Math.ceil(rows.length / 2);
      return document.querySelector('svg.ag-vh').outerHTML + half(rows.slice(0, n)) + half(rows.slice(n));
    })(),
  }));
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const fill = { CSS: parts.css, ICON: parts.icon, H1: esc(parts.h1), CHART_TITLE: esc(parts.chartTitle), CHART: parts.chart, AGENTS: parts.agents };
  cardHtml = readFileSync(join(here, 'og/template.html'), 'utf8').replace(/\{\{(\w+)\}\}/g, (_, k) => fill[k]);

  const shoot = async (w, h) => {
    const p = await (await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })).newPage();
    await p.route((u) => !u.href.startsWith(base), (r) => r.abort());
    await p.goto(base + '/__og.html');
    await p.evaluate(() => document.fonts.ready);
    // line the chart title up with the chart's lane labels
    await p.evaluate(() => {
      const t = document.querySelector('.card-chart text.t').getBoundingClientRect().left;
      document.querySelector('.card-r h2').style.paddingLeft = `${t - document.querySelector('.card-r').getBoundingClientRect().left}px`;
    });
    return p;
  };

  const p1 = await shoot(1200, 630);
  let jpg;
  for (let q = 92; q >= 40; q -= 4) {
    jpg = await p1.screenshot({ type: 'jpeg', quality: q });
    if (jpg.length < 100000) { console.log(`og.jpg quality ${q}`); break; }
  }
  if (jpg.length >= 100000) throw new Error('og.jpg over 100 KB');
  writeFileSync(join(site, 'src/og.jpg'), jpg);

  const p2 = await shoot(1280, 640);
  const png = await p2.screenshot({ type: 'png' });
  if (png.length >= 1024 * 1024) throw new Error('social-preview.png over 1 MB');
  writeFileSync(join(site, '../assets/screenshots/social-preview.png'), png);
} finally {
  await browser.close();
  server.close();
}

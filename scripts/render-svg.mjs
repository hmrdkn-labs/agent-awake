#!/usr/bin/env node
// Rasterises SVGs to transparent PNGs with the Chromium that Playwright installed in ~/.cache/agent-awake-pw
// (ImageMagick's own SVG renderer drops strokes). Usage: render-svg.mjs <in.svg>:<size>:<out.png> ...
// One-time setup for the renderer (needs Node and npm):
//   mkdir -p ~/.cache/agent-awake-pw && cd ~/.cache/agent-awake-pw && npm init -y && npm install playwright && npx playwright install chromium
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const require = createRequire(join(homedir(), '.cache/agent-awake-pw/package.json'));
const { chromium } = require('playwright');
const browser = await chromium.launch({ args: ['--use-mock-keychain', '--password-store=basic'] });
try {
  const page = await browser.newPage();
  for (const job of process.argv.slice(2)) {
    const [svg, size, out] = job.split(':');
    const px = Number(size);
    const src = `data:image/svg+xml;base64,${readFileSync(svg).toString('base64')}`;
    await page.setViewportSize({ width: px, height: px });
    await page.setContent(`<body style="margin:0;background:transparent"><img src="${src}" width="${px}" height="${px}" style="display:block">`);
    await page.locator('img').evaluate((i) => i.decode());
    await page.screenshot({ path: out, omitBackground: true });
  }
} finally {
  await browser.close();
}

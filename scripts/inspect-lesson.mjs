#!/usr/bin/env node
// Open a built lesson page in headless Chrome, screenshot it, and report layout problems
// that tests cannot see: console errors, sideways scrolling, and SVG text that collides
// with other text or runs past its box.
// Usage: node scripts/inspect-lesson.mjs <lessons/week-NN.html> <out-dir>
// Needs playwright-core (resolvable, or PLAYWRIGHT_CORE=<path to the package>) and Chrome
// or Chromium (CHROME_PATH overrides the search).
// Exit 0 when clean, 1 when a problem is found, 2 on usage or setup error.

import { existsSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [page, outDir] = process.argv.slice(2);
if (!page || !outDir || !existsSync(page)) {
  console.error('Usage: node scripts/inspect-lesson.mjs <lessons/week-NN.html> <out-dir>');
  process.exit(2);
}

async function loadPlaywright() {
  if (process.env.PLAYWRIGHT_CORE) return createRequire(join(resolve(process.env.PLAYWRIGHT_CORE), 'package.json'))('./');
  try {
    return await import('playwright-core');
  } catch {
    console.error('ERROR: playwright-core is not installed. Install it anywhere and set PLAYWRIGHT_CORE=<path to node_modules/playwright-core>.');
    process.exit(2);
  }
}

const CHROMES = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
const chrome = process.env.CHROME_PATH ?? CHROMES.find((p) => existsSync(p));
if (!chrome) {
  console.error('ERROR: no Chrome or Chromium found. Set CHROME_PATH.');
  process.exit(2);
}

const { chromium } = await loadPlaywright();
mkdirSync(outDir, { recursive: true });
const url = pathToFileURL(resolve(page)).href;
const browser = await chromium.launch({ executablePath: chrome, headless: true });
const problems = [];
const shots = [];

// A screenshot that cannot be taken is a finding, not a crash.
async function shoot(target, file, where, options = {}) {
  try {
    await target.screenshot({ path: join(outDir, file), timeout: 15000, animations: 'disabled', ...options });
    shots.push(file);
  } catch (err) {
    problems.push(`${where}: could not screenshot ${file}: ${err.message.split('\n')[0]}`);
  }
}

// Runs in the page: text-on-text collisions, and text that runs past any box it starts in.
function figureProblems() {
  const out = [];
  const boxOf = (el) => el.getBBox();
  const hit = (a, b) => a.x < b.x + b.width - 1 && b.x < a.x + a.width - 1 && a.y < b.y + b.height - 1 && b.y < a.y + a.height - 1;
  document.querySelectorAll('figure svg').forEach((svg, f) => {
    const step = svg.closest('[id]')?.id ?? `figure-${f + 1}`;
    const texts = [...svg.querySelectorAll('text')].map((el) => ({ el, box: boxOf(el), label: el.textContent.trim().slice(0, 40) }));
    const rects = [...svg.querySelectorAll('rect')].map(boxOf);
    for (let i = 0; i < texts.length; i++) {
      for (let j = i + 1; j < texts.length; j++) {
        if (hit(texts[i].box, texts[j].box)) out.push(`${step}: text "${texts[i].label}" overlaps "${texts[j].label}"`);
      }
      const t = texts[i].box;
      const startX = t.x + 1;
      const midY = t.y + t.height / 2;
      const holders = rects.filter((r) => startX >= r.x && startX <= r.x + r.width && midY >= r.y && midY <= r.y + r.height);
      if (holders.some((r) => t.x + t.width > r.x + r.width + 1)) out.push(`${step}: text "${texts[i].label}" runs past its box`);
      const vb = svg.viewBox.baseVal;
      if (vb && vb.width && (t.x < vb.x - 1 || t.x + t.width > vb.x + vb.width + 1)) out.push(`${step}: text "${texts[i].label}" runs outside the figure`);
    }
  });
  return out;
}

for (const [width, mode] of [[1280, 'dark'], [1280, 'light'], [390, 'dark']]) {
  const tab = await browser.newPage({ viewport: { width, height: 900 }, colorScheme: mode });
  const where = `${width}px ${mode}`;
  tab.on('pageerror', (e) => problems.push(`${where}: page error: ${e.message}`));
  tab.on('console', (m) => m.type() === 'error' && problems.push(`${where}: console error: ${m.text()}`));
  await tab.addInitScript(() => localStorage.clear());
  await tab.goto(url);
  await tab.waitForTimeout(500);

  if (await tab.evaluate(() => document.documentElement.scrollWidth > innerWidth)) problems.push(`${where}: the page scrolls sideways`);
  const wide = await tab.$$eval('.lp-codeblock, .lp-command', (els) => els.filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.closest('[id]')?.id ?? '?'));
  for (const id of wide) problems.push(`${where}: a code block in ${id} scrolls sideways`);

  const name = `${width}-${mode}`;
  await shoot(tab, `page-${name}.png`, where, { fullPage: true });
  if (width === 1280) {
    problems.push(...(await tab.evaluate(figureProblems)).map((p) => `${where}: ${p}`));
    const figures = tab.locator('figure');
    for (let i = 0; i < (await figures.count()); i++) {
      await shoot(figures.nth(i), `figure-${i + 1}-${mode}.png`, where);
    }
  }
  await tab.close();
}
await browser.close();

console.log(`SCREENSHOTS: ${shots.length} in ${outDir}`);
for (const s of shots) console.log(`  ${s}`);
if (problems.length) {
  console.log(`PROBLEMS: ${problems.length}`);
  for (const p of [...new Set(problems)]) console.log(`  - ${p}`);
  process.exit(1);
}
console.log('CLEAN: no console errors, no sideways scrolling, no colliding or overflowing figure text');

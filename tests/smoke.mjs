// Smoke test: node tests/smoke.mjs [baseURL] [--shots dir]
// Checks overflow, console errors, and that menu/pages/drawer/games/terminal open at 3 widths.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const args = process.argv.slice(2);
const BASE = args.find(a => a.startsWith('http')) || 'http://localhost:8803/';
const si = args.indexOf('--shots'); const SHOTS = si >= 0 ? args[si + 1] : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const SIZES = [[1440, 900, 'd'], [390, 800, 'm'], [320, 700, 's']];
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let fails = 0;
const fail = (m) => { fails++; console.log('  FAIL', m); };
for (const [w, h, t] of SIZES) {
  const ctx = await b.newContext({ viewport: { width: w, height: h } });
  const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push('pageerror: ' + e.message));
  pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|itunes|net::ERR/i.test(m.text())) errs.push(m.text()); });
  const shot = async (n) => SHOTS && pg.screenshot({ path: `${SHOTS}/${t}_${n}.png` });
  const ov = async (tag) => {
    const o = await pg.evaluate(() => Math.max(document.documentElement.scrollWidth - innerWidth,
      ...[...document.querySelectorAll('.pg.on, .lab.open, .lab.open .pn.on')].map(e => e.scrollWidth - e.clientWidth)));
    if (o > 0) fail(`${t} ${tag} overflow ${o}px`);
  };
  console.log(`[${w}x${h}]`);
  await pg.goto(BASE); await pg.waitForTimeout(2600); await shot('home'); await ov('home');
  if (!(await pg.evaluate(() => !!window.KKWorld))) fail('KKWorld missing');
  // drag the planet
  await pg.mouse.move(w / 2, h * 0.8); await pg.mouse.down(); await pg.mouse.move(w / 2 - 200, h * 0.8, { steps: 8 }); await pg.mouse.up();
  await pg.waitForTimeout(600); await shot('drag');
  // menu
  await pg.click('#mmtg'); await pg.waitForTimeout(700); await shot('menu');
  if ((await pg.getAttribute('#mmtg', 'aria-expanded')) !== 'true') fail('menu did not open');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(400);
  // pages
  for (const p of ['works', 'about', 'contact']) {
    await pg.evaluate(p => KKPages.open(p), p); await pg.waitForTimeout(1800);
    if ((await pg.evaluate(() => KKPages.current())) !== p) fail(`page ${p} not open`);
    await shot(p); await ov(p);
  }
  await pg.evaluate(() => KKPages.open('works', { index: 2 })); await pg.waitForTimeout(1800); await shot('detail'); await ov('detail');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(900); await pg.keyboard.press('Escape'); await pg.waitForTimeout(900);
  // drawer tabs + games
  for (const tab of ['music', 'film', 'play', 'term']) {
    await pg.evaluate(t => KKLab.open(t), tab); await pg.waitForTimeout(900);
    const on = await pg.evaluate(() => document.querySelector('#lab').classList.contains('open'));
    if (!on) fail(`drawer ${tab} not open`);
    await shot('lab_' + tab); await ov('lab ' + tab);
    if (tab === 'play') {
      for (const g of await pg.$$eval('[data-g]', els => els.map(e => e.dataset.g))) {
        await pg.click(`[data-g="${g}"]`); await pg.waitForTimeout(500); await shot('game_' + g); await ov('game ' + g);
        if (await pg.evaluate(g => document.querySelector(`.gm[data-m="${g}"]`)?.hidden, g)) fail(`game ${g} hidden`);
      }
    }
    if (tab === 'term') {
      await pg.fill('#tin', 'help'); await pg.press('#tin', 'Enter'); await pg.waitForTimeout(300);
      if (!(await pg.evaluate(() => document.querySelector('#tout').textContent.length > 20))) fail('terminal no output');
      await shot('term_help');
    }
  }
  await pg.evaluate(() => KKLab.close && KKLab.close());
  if (errs.length) fail(`${t} console errors: ${errs.join(' | ')}`);
  await ctx.close();
}
await b.close();
console.log(fails ? `${fails} FAILURE(S)` : 'ALL OK');
process.exit(fails ? 1 : 0);

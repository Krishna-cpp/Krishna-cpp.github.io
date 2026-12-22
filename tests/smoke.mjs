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
  const shot = async (n) => { if (!SHOTS) return; const t0 = Date.now(); try { await pg.screenshot({ path: `${SHOTS}/${t}_${n}.png`, timeout: 60000, animations: 'disabled' }) } catch (e) { console.log(`  (screenshot ${n} timed out; software GL is slow, not a test failure)`) } const d = Date.now() - t0; if (d > 4000) console.log(`  slow shot ${n}: ${d}ms`); };
  const ov = async (tag) => {
    const o = await pg.evaluate(() => Math.max(document.documentElement.scrollWidth - innerWidth,
      ...[...document.querySelectorAll('.pg.on, .lab.open, .lab.open .pn.on, .arc.on .arc-home, .arc.on .arc-in')].map(e => e.scrollWidth - e.clientWidth)));
    if (o > 0) fail(`${t} ${tag} overflow ${o}px`);
  };
  console.log(`[${w}x${h}]`);
  await pg.goto(BASE, { timeout: 90000 }); await pg.waitForTimeout(3600); await shot('home'); await ov('home');
  if (!(await pg.evaluate(() => !!window.KKWorld))) fail('KKWorld missing');
  { // sound: off by default, toggle visible on home, and it flips state
    const sd = await pg.evaluate(() => { const b = document.querySelector('.snd'), r = b && b.getBoundingClientRect(); return { api: !!window.KKSfx, on: window.KKSfx && KKSfx.on(), vis: !!r && r.width > 30 && r.right <= innerWidth && r.top >= 0 } });
    if (!sd.api || sd.on || !sd.vis) fail(`${t} sound toggle ${JSON.stringify(sd)}`);
    await pg.click('.snd'); const on = await pg.evaluate(() => KKSfx.on()); await pg.click('.snd');
    if (!on || await pg.evaluate(() => KKSfx.on())) fail(`${t} sound toggle does not flip`);
  }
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
    if (p === 'about') { // nothing in the timeline may be clipped (a global .tl rule once capped it at 200px)
      const cut = await pg.evaluate(() => [...document.querySelectorAll('.atl .te')].filter(e => { const r = e.getBoundingClientRect(), o = e.closest('.atl').getBoundingClientRect(); return r.bottom > o.bottom + 1 }).length);
      if (cut) fail(`${t} ${cut} timeline entries clipped`);
    }
  }
  await pg.evaluate(() => KKPages.open('works', { index: 2 })); await pg.waitForTimeout(1800); await shot('detail'); await ov('detail');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(900); await pg.keyboard.press('Escape'); await pg.waitForTimeout(900);
  // drawer tabs + games
  for (const tab of ['music', 'film', 'play', 'term']) {
    await pg.evaluate(t => KKLab.open(t), tab); await pg.waitForTimeout(900);
    const on = await pg.evaluate(t => t === 'play' ? KKArcade.isOpen() : document.querySelector('#lab').classList.contains('open'), tab);
    if (!on) fail(`drawer ${tab} not open`);
    if (tab === 'play') { await shot('play_arcade'); await pg.evaluate(() => KKArcade.close()); await pg.waitForTimeout(700); continue; }
    await shot('lab_' + tab); await ov('lab ' + tab);
    if (tab === 'music') {
      // regression: a stray global class once made the current track invisible
      await pg.evaluate(() => document.querySelector('#tl button[data-i="0"]').click()); await pg.waitForTimeout(300);
      const op = await pg.evaluate(() => { const b = document.querySelector('#tl button.cur'); return b ? +getComputedStyle(b).opacity : -1 });
      if (op !== 1) fail(`${t} current track row not visible (opacity ${op})`);
    }
    if (tab === 'term') {
      await pg.fill('#tin', 'help'); await pg.press('#tin', 'Enter'); await pg.waitForTimeout(300);
      if (!(await pg.evaluate(() => document.querySelector('#tout').textContent.length > 20))) fail('terminal no output');
      await shot('term_help');
    }
  }
  await pg.evaluate(() => KKLab.close && KKLab.close());
  // arcade + every game
  await pg.evaluate(() => KKArcade.open()); await pg.waitForTimeout(900); await shot('arcade'); await ov('arcade');
  if (!(await pg.evaluate(() => KKArcade.isOpen()))) fail('arcade did not open');
  for (const g of await pg.evaluate(() => KKArcade.games().map(g => g.id))) {
    await pg.click(`[data-game="${g}"]`); await pg.waitForTimeout(600); await shot('game_' + g + '_intro');
    await pg.keyboard.press('Enter'); await pg.waitForTimeout(400);
    if (g === 'epoch') { for (const k of 'TRAIN') await pg.keyboard.press(k); await pg.keyboard.press('Enter'); await pg.waitForTimeout(1400); }
    else if (g === 'loss') { await pg.keyboard.press('3'); await pg.keyboard.press('Space'); await pg.waitForTimeout(1500); }
    else { for (let i = 0; i < 4; i++) { await pg.keyboard.press('Space'); await pg.waitForTimeout(450); } }
    await shot('game_' + g); await ov('game ' + g);
    const o = await pg.evaluate(() => { const s = document.querySelector('.arc-stage').getBoundingClientRect(); return s.bottom <= innerHeight + 1 && s.height > 150 });
    if (!o) fail(`${t} game ${g} stage off-screen or too small`);
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
  }
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(800);
  if (await pg.evaluate(() => KKArcade.isOpen())) fail('arcade did not close on Esc');
  if (t === 'd') { // résumé must print on exactly one A4 page
    await pg.emulateMedia({ media: 'print' }); const pdf = await pg.pdf({ format: 'A4', preferCSSPageSize: true }); await pg.emulateMedia({ media: 'screen' });
    const n = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length; if (n !== 1) fail(`résumé prints on ${n} pages`);
  }
  if (errs.length) fail(`${t} console errors: ${errs.join(' | ')}`);
  await ctx.close();
}
await b.close();
console.log(fails ? `${fails} FAILURE(S)` : 'ALL OK');
process.exit(fails ? 1 : 0);

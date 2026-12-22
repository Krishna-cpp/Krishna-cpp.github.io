// Accessibility audit with axe-core: node tests/a11y.mjs [url]
import { chromium } from '@playwright/test';
import { createRequire } from 'node:module';
const axeSrc = (await import('node:fs')).readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const BASE = process.argv[2] || 'http://localhost:8803/';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
await pg.goto(BASE, { timeout: 90000 }); await pg.waitForTimeout(3500);
const states = [['home', null], ['works', "KKPages.open('works')"], ['detail', "KKPages.open('works',{index:3})"], ['about', "KKPages.open('about')"], ['contact', "KKPages.open('contact')"],
  ['music', "KKPages.close();KKLab.open('music')"], ['term', "KKLab.open('term')"], ['arcade', "KKLab.close();KKArcade.open()"], ['epoch', "KKArcade.open('epoch')"], ['commit', "KKArcade.open('commit')"]];
let total = 0;
for (const [name, js] of states) {
  if (js) { await pg.evaluate(js); await pg.waitForTimeout(1500) }
  await pg.addScriptTag({ content: axeSrc });
  const r = await pg.evaluate(() => axe.run(document, { resultTypes: ['violations'] }));
  const v = r.violations.filter(x => x.impact === 'serious' || x.impact === 'critical');
  total += v.length;
  console.log(`[${name}] ${v.length ? '' : 'ok'}`);
  for (const x of v) console.log(`  ${x.impact} ${x.id}: ${x.help} (${x.nodes.length}) e.g. ${x.nodes[0].target.join(' ')} ${x.nodes[0].failureSummary?.split('\n')[1] || ''}`);
}
await b.close(); console.log(total ? `${total} serious/critical issue types` : 'no serious/critical issues'); process.exit(total ? 1 : 0);

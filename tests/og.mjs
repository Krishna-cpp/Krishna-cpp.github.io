// Renders og-image.png (1200x630) and apple-touch-icon.png from the live local build.
import { chromium } from '@playwright/test';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 1200, height: 630 } });
await pg.goto('http://localhost:8803/', { timeout: 90000 }); await pg.waitForTimeout(5000);
await pg.addStyleTag({ content: '.hint,.labbtn,.chip,.mm{display:none!important}' }); await pg.waitForTimeout(800);
await pg.screenshot({ path: 'og-image.png', animations: 'disabled', timeout: 120000 });
const p2 = await b.newPage({ viewport: { width: 180, height: 180 } });
await p2.setContent(`<style>html,body{margin:0;background:#050505}</style><img src="http://localhost:8803/favicon.svg" width="180" height="180">`); await p2.waitForTimeout(300);
await p2.screenshot({ path: 'apple-touch-icon.png' });
await b.close();

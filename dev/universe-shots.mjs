// universe-shots.mjs — look at the homepage sky the way visitors will.
//
// Screenshots / in every theme (light, dark, nebula) at a few real viewport
// sizes, after the first-visit arrival has played, and fails on console errors.
// The sky is drawn by assets/js/universe.js and placed by % of the viewport, so
// one size is never enough: this is the quick visual loop for that page.
//
//   cd dev && npm install                       # once
//   ./serve 8000                                # in another shell
//   node dev/universe-shots.mjs                 # all themes × sizes
//   node dev/universe-shots.mjs --base http://localhost:8123 --themes light --sizes 1440x900
//   node dev/universe-shots.mjs --hover blog    # also shoot with a body hovered
//   node dev/universe-shots.mjs --full          # whole page (phones scroll a little)
//
// Shots land in /tmp/lnzh-universe/ (or --out). Exit 1 on any console error.

import { createRequire } from 'node:module';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const argv = process.argv.slice(2);
const opt = (name, fallback) => {
    const i = argv.indexOf(name);
    return i === -1 ? fallback : argv[i + 1];
};

const BASE = opt('--base', 'http://localhost:8000').replace(/\/$/, '');
const OUT = opt('--out', '/tmp/lnzh-universe');
const THEMES = opt('--themes', 'light,dark,cosmic').split(',');
const SIZES = opt('--sizes', '1440x900,1280x720,1024x768,820x1180,390x844').split(',')
    .map((s) => s.split('x').map(Number));
const HOVER = opt('--hover', '');
const SCALE = Number(opt('--scale', '2'));
const FULL = argv.includes('--full');

mkdirSync(OUT, { recursive: true });
const SYSTEM_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch({
    executablePath: existsSync(SYSTEM_CHROME) ? SYSTEM_CHROME : undefined,
});

const errors = [];
for (const theme of THEMES) {
    for (const [w, h] of SIZES) {
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: SCALE });
        await ctx.addInitScript((t) => {
            try {
                if (t === 'cosmic') {
                    localStorage.setItem('theme', 'dark');
                    localStorage.setItem('palette', 'cosmic');
                } else {
                    localStorage.setItem('theme', t);
                    localStorage.removeItem('palette');
                }
            } catch (e) { /* ignore */ }
        }, theme);
        const page = await ctx.newPage();
        page.on('console', (m) => { if (m.type() === 'error') errors.push(`${theme} ${w}x${h}: ${m.text()}`); });
        page.on('pageerror', (e) => errors.push(`${theme} ${w}x${h}: ${e.message}`));
        await page.goto(`${BASE}/`, { waitUntil: 'load' });
        await page.waitForTimeout(3600);                       // let the arrival play out
        const file = join(OUT, `home-${theme}-${w}x${h}.png`);
        await page.screenshot({ path: file, fullPage: FULL });
        console.log(file);
        if (HOVER) {
            const target = page.locator(`.body--${HOVER} .body-link`);
            if (await target.count()) {
                await target.hover({ force: true });   // bodies bob, so never "stable"
                await page.waitForTimeout(1200);
                const hf = join(OUT, `home-${theme}-${w}x${h}-hover-${HOVER}.png`);
                await page.screenshot({ path: hf });
                console.log(hf);
            }
        }
        await ctx.close();
    }
}
await browser.close();
if (errors.length) {
    console.error('\nconsole errors:\n  ' + errors.join('\n  '));
    process.exit(1);
}

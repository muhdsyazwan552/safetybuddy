// List the visible controls of some pages, signed in as a role. Read only.
// node explore.mjs inspector /inspector/incidents /inspector/visits?status=returned
import { launchBrowser } from './browser.mjs';
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { creds, VIEW } from './lib.mjs';

const [role, ...paths] = process.argv.slice(2);
const out = path.resolve('explore');
fs.mkdirSync(out, { recursive: true });
const browser = await launchBrowser();
const page = await (await browser.newContext({ viewport: VIEW, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
const acc = creds.accounts[role];
await page.goto(`${creds.baseUrl}/login`);
await page.fill('#email', acc.email);
await page.fill('#password', acc.password);
await Promise.all([page.waitForURL((u) => !u.pathname.startsWith('/login')), page.click('button[type=submit]')]);

for (const [i, p] of paths.entries()) {
    await page.goto(`${creds.baseUrl}${p}`);
    await page.waitForLoadState('networkidle').catch(() => {});
    await page.waitForTimeout(600);
    const name = `${role}-${i + 1}`;
    await page.screenshot({ path: path.join(out, `${name}.png`), fullPage: true });
    const items = await page.$$eval('main a,main button,main select,main input,main textarea,main label,main h1,main h2', (els) =>
        els.filter((e) => e.offsetParent !== null).map((e) => `${e.tagName.toLowerCase()}${e.type ? '[' + e.type + ']' : ''}${e.getAttribute('href') ? ' ' + e.getAttribute('href') : ''} "${(e.innerText || e.placeholder || e.value || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 90)}"`));
    console.log(`\n=== ${name} ${page.url()}\n${items.join('\n')}`);
}
await browser.close();

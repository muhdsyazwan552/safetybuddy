// Add (or replace) the result screen of a recorded tutorial without doing the action again.
// node addFinal.mjs <slug> <role> <path> "<css or text=... locator>" "<caption>" "<sub>" [keepSteps]
import { launchBrowser } from './browser.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { creds, VIEW } from './lib.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const [slug, role, where, target, caption, sub, keep] = process.argv.slice(2);
const dir = path.resolve(here, '../remotion/public/frames', slug);
const data = JSON.parse(fs.readFileSync(path.join(dir, 'steps.json'), 'utf8'));
const steps = data.steps.filter((s) => !s.final).slice(0, keep ? Number(keep) : undefined);

const b = await launchBrowser();
const web = data.format === 'web';
const page = await (await b.newContext(web ? { viewport: data.viewport, deviceScaleFactor: data.scale } : { viewport: VIEW, deviceScaleFactor: 3, isMobile: true, hasTouch: true })).newPage();
if (role.startsWith('contractor-')) {
    await page.goto(creds.baseUrl + creds.contractor[role === 'contractor-leader' ? 'leader' : 'staff']);
} else {
    const a = creds.accounts[role];
    await page.goto(creds.baseUrl + '/login');
    await page.fill('#email', a.email);
    await page.fill('#password', a.password);
    await Promise.all([page.waitForURL((u) => !u.pathname.startsWith('/login')), page.click('button[type=submit]')]);
}
await page.waitForLoadState('networkidle').catch(() => {});
// `where` is a path to open, or "tab:<Name>" for a contractor tab, optionally "|search:<text>"
for (const part of where.split('|')) {
    if (part.startsWith('tab:')) await page.locator('nav.fixed button').filter({ hasText: part.slice(4) }).first().click();
    else if (part.startsWith('search:')) await page.locator('main input[type=search]').fill(part.slice(7));
    else if (part.startsWith('/')) await page.goto(creds.baseUrl + part);
    await page.waitForLoadState('networkidle').catch(() => {});
    await page.waitForTimeout(800);
}
const loc = page.locator(target).first();
await loc.evaluate((el) => el.scrollIntoView({ block: 'center' }));
await page.waitForTimeout(400);
const bb = await loc.boundingBox();
const file = `${String(steps.length + 1).padStart(2, '0')}.png`;
await page.addStyleTag({ content: '.swal2-container:has(.swal2-toast){visibility:hidden!important}' });
await page.screenshot({ path: path.join(dir, file) });
steps.push({ image: file, caption, box: { x: bb.x, y: bb.y, w: bb.width, h: bb.height }, sub, final: true });
const json = JSON.stringify({ ...data, steps }, null, 2);
fs.writeFileSync(path.join(dir, 'steps.json'), json);
fs.writeFileSync(path.resolve(here, '../remotion/src/tutorials', `${slug}.json`), json);
console.log(`${slug}: ${steps.length} steps, final box`, bb);
await b.close();

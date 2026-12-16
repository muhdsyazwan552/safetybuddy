// Screenshots and controls of admin pages at desktop size. Read only. node explore-web.mjs /path ...
import { launchBrowser } from './browser.mjs';
import { creds, WEB_VIEW } from './lib.mjs';
const b = await launchBrowser();
const page = await (await b.newContext({ viewport: WEB_VIEW, deviceScaleFactor: 1 })).newPage();
const a = creds.accounts.admin;
await page.goto(`${creds.baseUrl}/login`); await page.fill('#email', a.email); await page.fill('#password', a.password);
await Promise.all([page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 30000 }), page.click('button[type=submit]')]);
for (const [i, p] of process.argv.slice(2).entries()) {
  await page.goto(creds.baseUrl + p); await page.waitForTimeout(1800);
  await page.screenshot({ path: `explore/web-${i + 1}.png`, fullPage: true });
  const items = await page.$$eval('main h1, main h2, main h3, main a, main button, main input, main select, main textarea, main label, main th, [role=tab]', (els) => els.filter((e) => e.offsetParent !== null).map((e) => `${e.tagName.toLowerCase()}${e.type ? '[' + e.type + ']' : ''}${e.name ? ' name=' + e.name : ''}${e.getAttribute('href') ? ' ' + e.getAttribute('href') : ''}${e.title ? ' title=' + e.title : ''} "${(e.innerText || e.placeholder || e.value || '').replace(/\s+/g, ' ').slice(0, 50)}"`));
  const uniq = [...new Set(items)];
  console.log(`=== ${i + 1} ${p} -> ${new URL(page.url()).pathname}\n` + uniq.slice(0, 70).join('\n'));
}
await b.close();

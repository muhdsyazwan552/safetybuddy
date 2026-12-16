// General: the packages and the free trial, on the public home page (signed out). Read only.
import { startTutorial } from '../lib.mjs';

const t = await startTutorial('general-plans', 'guest', { web: true });
const { page } = t;

const nav = page.locator('header a[href="#pricing"], nav a[href="#pricing"]').first();
await t.shot('Click Pricing', nav, { sub: 'In the menu at the top of the home page.', noScroll: true });
await nav.click();
await page.waitForTimeout(1200);
const head = page.locator('h2').filter({ hasText: 'Clear pricing' }).first();
const section = head.locator('xpath=ancestor::section[1]');
await t.shot('The packages', head, { sub: 'Each package lists its price and what it includes.', noTap: true });
const cards = section.locator('a[href="/register-view"]');
const n = await cards.count();
for (let i = 0; i < Math.min(n, 3); i++) {
    const card = cards.nth(i).locator('xpath=ancestor::div[contains(@class,"rounded")][1]');
    const label = (await card.innerText()).split('\n').map((s) => s.trim()).filter(Boolean)[0] || 'Package';
    await t.shot(label, card, { sub: i === 0 ? 'Compare the users and features of each package.' : '', noTap: true });
}
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(400);
const banner = page.locator('a[href="/register-view"]').filter({ hasText: 'Start free trial' }).first().locator('xpath=..');
await t.shot('Start with a free trial', banner, { sub: 'Create an account, verify your e-mail, sign in, then choose Start free trial. 3 days, once.', noScroll: true });
const faq = page.locator('button').filter({ hasText: 'How quickly can we start?' }).first();
await faq.click().catch(() => {});
await page.waitForTimeout(500);
await t.shot('How quickly can we start?', faq.locator('xpath=ancestor::*[self::div or self::li][1]'), { sub: 'Quick answers sit below the packages.', final: true, noTap: true });
await t.finish();

// Contractor leader: acknowledge the Safety Passport rules so the company becomes Active.
// To have something to tick, the last rule is unticked first (not filmed); the video ticks it again,
// so the company ends as it started.
// node tutorials/contractor-safety-passport.mjs [--submit]
import { startTutorial, SUBMIT } from '../lib.mjs';

const t = await startTutorial('contractor-safety-passport', 'contractor-leader');
const { page } = t;
const tab = (name) => page.locator('nav.fixed button').filter({ hasText: name }).first();
const rows = () => page.locator('button[aria-label="Untick topic"], button[aria-label="Tick topic"]');
const scrollTo = async (loc) => {
    await loc.evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 90 }));
    await page.waitForTimeout(300);
};

// set up (not filmed): untick the last rule, then go back to the start screen
await tab('Passport').click();
await t.settle(700);
const lastToggle = rows().last();
if ((await lastToggle.getAttribute('aria-label')) === 'Untick topic') {
    await lastToggle.click();
    await t.settle(1200);
}
await tab('Attendance').click();
await t.settle(700);
await page.evaluate(() => window.scrollTo({ top: 0 }));

await t.shot('Tap Passport', tab('Passport'), { sub: 'The Safety Passport rules for your company.', noScroll: true });
await tab('Passport').click();
await t.settle(700);
const banner = page.locator('main p:has-text("Safety Passport")').filter({ hasText: /company is/ }).locator('xpath=ancestor::div[contains(@class,"rounded-3xl")][1]');
await scrollTo(banner);
await t.shot('Check the status', banner, { sub: 'Amber means a rule is not ticked yet. The company stays inactive until all are ticked.', noTap: true, noScroll: true });

// brief the team first, then open and tick each rule that is not ticked
const row = rows().last().locator('xpath=..');
const opener = row.locator('button').nth(1);
await t.shot('Open the rule and read it', opener, { sub: 'Brief your team on it. The tick unlocks after you open the rule.' });
await opener.click();
await page.waitForTimeout(500);
const tick = rows().last();
await t.shot('Tick it', tick, { sub: 'Do this for every rule that is not ticked yet.' });

if (SUBMIT) {
    await tick.click();
    await t.settle(1500);
} else {
    await tick.click(); // the dry run must also leave the company as it was
    await t.settle(1500);
}
await page.evaluate(() => window.scrollTo({ top: 0 }));
await tab('Passport').click();
await t.settle(500);
const done = page.locator('main p:has-text("company is ACTIVE")').locator('xpath=ancestor::div[contains(@class,"rounded-3xl")][1]');
await scrollTo(done);
await t.shot('Done! Company is Active', done, { sub: 'All rules ticked. Download the Safety Passport PDF from here.', final: true, noScroll: true });

await t.finish();

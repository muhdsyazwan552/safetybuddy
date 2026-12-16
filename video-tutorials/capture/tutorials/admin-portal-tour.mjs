// Company Admin: the dashboard and the side menu, on a computer. Read only. node tutorials/admin-portal-tour.mjs
import { startTutorial } from '../lib.mjs';
import { blurPrivate } from './shared/admin.mjs';

const t = await startTutorial('admin-portal-tour', 'admin', { web: true });
const { page } = t;
blurPrivate(t);
const card = (title) => page.locator('main h2').filter({ hasText: title }).first().locator('xpath=ancestor::div[contains(@class,"rounded")][1]');
const row = card('Total Inspections').locator('xpath=..');

await t.shot('Your dashboard', row, { sub: 'Inspections, NC / CC cases and incidents at a glance.', noTap: true });
await t.shot('What is still open', card('Incomplete Inspections'), { sub: 'Records waiting for the Supervisor or the Manager, or returned.', noTap: true });
const menu = page.locator('a[href$="/compliance-metrics"]:visible').first().locator('xpath=ancestor::*[.//a[contains(@href,"/monthly-reports")]][1]');
await t.shot('Everything is in the menu', menu, { sub: 'Set up: Safety Passport, Employee, Contractor, Project. Then records and reports.', noTap: true, noScroll: true });
const filter = page.locator('main select').first();
await t.shot('Pick a project and period', filter, { sub: 'The charts below follow your choice.' });
await page.evaluate(() => window.scrollTo(0, 0));
const logo = page.getByRole('button', { name: 'Open company settings menu' });
await t.shot('Click your logo', logo, { sub: 'Company settings and Logout.', noScroll: true });
await logo.click();
await page.waitForTimeout(500);
const drop = page.locator('button:visible').filter({ hasText: 'Logout' }).first().locator('xpath=ancestor::div[.//button[contains(., "Settings")]][1]');
await t.shot('Settings and Logout', drop, { sub: 'Settings has your company profile.', final: true, noScroll: true, noTap: true });
await t.finish();

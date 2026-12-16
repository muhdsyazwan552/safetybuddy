// Company Admin: the Contractor menu: the list, a contractor's details and the share link. Read only.
import { startTutorial } from '../lib.mjs';
import { blurPrivate, menuTo } from './shared/admin.mjs';

const t = await startTutorial('admin-contractors', 'admin', { web: true });
const { page } = t;
blurPrivate(t, { wide: true });
await menuTo(t, 'Contractor', '/executor-project', { sub: 'Under Project Setting, on the left.' });
await t.shot('Your contractor companies', page.locator('main tbody tr').first(), { sub: 'Active once its leader agrees to every Safety Passport rule.', noTap: true });
const limit = page.locator('main h2').filter({ hasText: 'Contractor limit' }).first().locator('xpath=ancestor::section[1]');
await t.shot('Your contractor slots', limit, { sub: 'Full? Add Contractor Slot buys more.', noTap: true });
const view = page.locator('main a[title="View details"]').first();
await t.shot('Click the eye', view, { sub: 'Open the contractor\'s details.' });
await Promise.all([page.waitForURL(/\/executors\/\d+\/staff/, { timeout: 30000, waitUntil: 'commit' }), view.click()]);
await t.settle(1500);
const cards = page.locator('main button').filter({ hasText: 'PRESENT TODAY' }).first().locator('xpath=..');
await t.shot('Everything at a glance', cards, { sub: 'Staff, attendance, open NC / CC, Safety Passport and machinery.', noTap: true });
await t.shot('Their workers', page.locator('main table').last(), { sub: 'Status, Safety Passport, approval and certificates.', noTap: true });
await page.evaluate(() => { window.scrollTo(0, 0); document.querySelector('main')?.scrollTo(0, 0); }); // the admin pages scroll inside <main>
await page.waitForTimeout(300);
await t.shot('Click Share link', page.locator('main button').filter({ hasText: 'Share link' }).first(), { sub: 'Send the staff link and the leader link to the contractor.', final: true, noScroll: true });
await t.finish();

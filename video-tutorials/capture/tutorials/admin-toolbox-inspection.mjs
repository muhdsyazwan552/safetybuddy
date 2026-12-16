// Company Admin: the Toolbox & Inspection menu. Read only.
import { startTutorial } from '../lib.mjs';
import { blurPrivate, menuTo } from './shared/admin.mjs';

const t = await startTutorial('admin-toolbox-inspection', 'admin', { web: true });
const { page } = t;
blurPrivate(t);
await menuTo(t, 'Toolbox & Inspection', '/inspection', { sub: 'Under Inspection, on the left.' });
await t.shot('Every site visit', page.locator('main tbody tr').first(), { sub: 'Project, inspector, toolbox talk, inspections and status.', noTap: true });
const status = page.locator('main select').first();
await t.shot('Filter by status', status, { sub: 'Pending verification, Verified, Approved or Returned.' });
const view = page.locator('main a[href="/site-visits/talk-61"]').first();
await t.shot('Click the eye', view, { sub: 'Open a toolbox talk and its inspections.' });
await Promise.all([page.waitForURL(/\/site-visits\/talk-61/, { timeout: 30000, waitUntil: 'commit' }), view.click()]);
await t.settle(1500);
const progress = page.locator('section[aria-label="Review progress"]').first();
if (await progress.count()) await t.shot('Who has checked it', progress, { sub: 'Inspector, then Supervisor, then Manager.', noTap: true });
await t.shot('The toolbox talk', page.locator('main h2').filter({ hasText: 'Toolbox talk' }).first().locator('xpath=ancestor::section[1] | ancestor::div[contains(@class,"rounded")][1]').last(), { sub: 'Topic, group photo, attendance and Safety Passport sampling.', noTap: true });
await t.shot('Each inspection', page.locator('main a').filter({ hasText: 'View inspection detail' }).first(), { sub: 'The finding, its photo and its evaluation.' });
await page.evaluate(() => { window.scrollTo(0, 0); document.querySelector('main')?.scrollTo(0, 0); }); // the admin pages scroll inside <main>
await page.waitForTimeout(300);
await t.shot('Approved? Generate Report', page.locator('main a').filter({ hasText: 'Generate Report' }).first(), { sub: 'The PDF button appears once the Manager approves it.', final: true, noScroll: true });
await t.finish();

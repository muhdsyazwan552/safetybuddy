// Company Admin: which reports have a PDF and when the Generate Report button appears. Read only.
import { startTutorial } from '../lib.mjs';
import { blurPrivate } from './shared/admin.mjs';

const t = await startTutorial('admin-pdf-reports', 'admin', { web: true });
const { page } = t;
blurPrivate(t);
const button = () => page.locator('main a').filter({ hasText: 'Generate Report' }).first();
const go = async (p) => { await page.goto(t.url(p), { waitUntil: 'networkidle' }); await t.settle(800); };

await go('/site-visits/talk-61');
await t.shot('Toolbox talk & inspection', button(), { sub: 'The button appears once the Manager approves it.', noTap: true, noScroll: true });
await go('/case/nc/14');
await t.shot('NC and CC cases', button(), { sub: 'Once the case is Closed.', noTap: true, noScroll: true });
await go('/incident/10');
await t.shot('Incidents', button(), { sub: 'Once the Manager approves it.', noTap: true, noScroll: true });
await go('/daily-reports/25');
await t.shot('Daily report', button(), { sub: 'Once it is Complete: every toolbox talk and inspection of the day approved.', noTap: true, noScroll: true });
await go('/monthly-reports/17');
await t.shot('Monthly report', page.locator('main h1').first(), { sub: 'Once every daily report of the month is complete. Not yet? No button.', noTap: true, noScroll: true });
await go('/man-hour');
await t.shot('Manhours', button(), { sub: 'Any time there are records. It follows your filters.', noTap: true });
await go('/executors/13/staff');
await t.shot('Contractor report', button(), { sub: 'Any time, on the contractor\'s page.', noTap: true, noScroll: true });
await go('/daily-reports/25');
await t.shot('Click Generate Report', button(), { sub: 'The report opens in a new tab.', noScroll: true });
await page.goto(t.url('/pdf/daily/25?preview=1'), { waitUntil: 'networkidle' });
await page.waitForSelector('.page canvas', { timeout: 60000 }).catch(() => {});
await page.waitForTimeout(2500);
await t.shot('Your PDF report', null, { sub: 'Download it, print it or share it. Signatures show who verified and approved.', final: true });
await t.finish();

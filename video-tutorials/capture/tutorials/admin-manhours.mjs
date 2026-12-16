// Company Admin: the Company Manhours menu. Nothing is saved (Add daily manhour is not opened).
import { startTutorial } from '../lib.mjs';
import { blurPrivate, menuTo } from './shared/admin.mjs';

const t = await startTutorial('admin-manhours', 'admin', { web: true });
const { page } = t;
blurPrivate(t);
await menuTo(t, 'Company Manhours', '/man-hour', { sub: 'Under Man-Hour, on the left.' });
await t.shot('+ Add daily manhour', page.locator('main button').filter({ hasText: 'Add daily manhour' }).first(), { sub: 'Date, project, contractor, workers and hours per worker.', noTap: true });
await t.shot('Daily records', page.locator('main h2').filter({ hasText: 'Daily manhour records' }).first().locator('xpath=ancestor::*[self::section or self::div][contains(@class,"rounded")][1]'), { sub: 'One row per day, project and contractor.', noTap: true });
await t.shot('Day by day', page.locator('main h2').filter({ hasText: 'Daily project monitoring' }).first(), { sub: 'Workers and manhours of every day this month, then the charts.', noTap: true });
await page.evaluate(() => { window.scrollTo(0, 0); document.querySelector('main')?.scrollTo(0, 0); }); // the admin pages scroll inside <main>
await page.waitForTimeout(300);
await t.shot('Overall view', page.locator('main a[href="/man-hour/overall"]').first(), { sub: 'All contractor companies combined.', noScroll: true });
await t.shot('Pick dates and filters', page.locator('main h2').filter({ hasText: 'Manhour report' }).first().locator('xpath=ancestor::*[self::section or self::div][contains(@class,"rounded")][1]'), { sub: 'From, To, project and contractor.', noTap: true });
await t.shot('Click Generate Report', page.locator('main a').filter({ hasText: 'Generate Report' }).first(), { sub: 'A PDF of the records that match your filters.', final: true });
await t.finish();

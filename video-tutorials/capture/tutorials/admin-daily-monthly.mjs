// Company Admin: Daily Reports and Monthly Reports (SPGPNC & BSPR). Read only.
import { startTutorial } from '../lib.mjs';
import { blurPrivate, menuTo } from './shared/admin.mjs';

const t = await startTutorial('admin-daily-monthly', 'admin', { web: true });
const { page } = t;
blurPrivate(t);
await menuTo(t, 'Daily Reports', '/daily-reports', { sub: 'Under Reports, on the left.' });
await t.shot('Made for you', page.locator('main tbody tr').filter({ has: page.locator('a[href="/daily-reports/25"]') }).first(), { sub: 'One report per day, project and contractor: SPGPNC, BSPR rank and penalty.', noTap: true });
await t.shot('Complete or not', page.locator('main button').filter({ hasText: /^\s*Complete/ }).first().locator('xpath=..'), { sub: 'Complete once every toolbox talk and inspection of the day is approved.', noTap: true });
await t.shot('How the score works', page.locator('main a[href="/performance/learn-more"]').first(), { sub: 'Learn more explains SPGPNC, BSPR and penalties.', noTap: true });
const view = page.locator('main a[href="/daily-reports/25"]').first();
await t.shot('Click View', view, {});
await Promise.all([page.waitForURL(/\/daily-reports\/25/, { timeout: 30000, waitUntil: 'commit' }), view.click()]);
await t.settle(1500);
await t.shot('The score and the rank', page.locator('main h3').filter({ hasText: 'SPGPNC SCORE' }).first().locator('xpath=ancestor::*[self::section or self::div][contains(@class,"rounded")][1]').locator('xpath=..'), { sub: 'SPGPNC score, BSPR rank and the penalty.', noTap: true });
await menuTo(t, 'Monthly Reports', '/monthly-reports', { sub: 'Just below Daily Reports.' });
await t.shot('Monthly reports', page.locator('main tbody tr').first(), { sub: 'Complete once every daily report of the month is complete.', final: true, noTap: true });
await t.finish();

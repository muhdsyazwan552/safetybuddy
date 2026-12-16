// Company Admin: the Incident Statistic menu. Read only (Report Incident is not opened).
import { startTutorial } from '../lib.mjs';
import { blurPrivate, menuTo } from './shared/admin.mjs';

const t = await startTutorial('admin-incidents', 'admin', { web: true });
const { page } = t;
blurPrivate(t);
await menuTo(t, 'Incident Statistic', '/incident-statistic', { sub: 'Under Incident Statistics, on the left.' });
await t.shot('Filter', page.locator('main select').first().locator('xpath=..'), { sub: 'Project, year and month.', noTap: true });
await t.shot('Every incident', page.locator('main tbody tr').filter({ hasText: 'SBT/INC/001' }).first(), { sub: 'Code, type, project and status.', noTap: true });
const charts = page.locator('main button').filter({ hasText: 'Summary & Charts' }).first();
await t.shot('Click Summary & Charts', charts, { sub: 'Monthly totals and graphs.' });
await charts.click();
await page.waitForTimeout(1500);
await t.shot('Your incident figures', page.locator('main svg[class*="min-w-"]').first(), { sub: 'By type and by month.', noTap: true });
await t.shot('Report Incident', page.locator('main button').filter({ hasText: 'Report Incident' }).first(), { sub: 'Type, date, place, people and photos.', noTap: true });
await page.goto(t.url('/incident/10'), { waitUntil: 'networkidle' });
await t.settle(1000);
await t.shot('Track the review', page.locator('main').getByText('REVIEW PROGRESS').first().locator('xpath=ancestor::*[self::section or self::div][contains(@class,"rounded")][1]'), { sub: 'Submitted, verified by the Supervisor, approved by the Manager.', noTap: true });
await t.shot('Approved? Generate Report', page.locator('main a').filter({ hasText: 'Generate Report' }).first(), { sub: 'The PDF button appears once the Manager approves it.', final: true, noScroll: true });
await t.finish();

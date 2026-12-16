// Company Admin: a project's page: its inspector and contractor, edit, set inactive. Nothing is saved.
import { startTutorial } from '../lib.mjs';
import { blurPrivate, menuTo } from './shared/admin.mjs';

const t = await startTutorial('admin-project-team', 'admin', { web: true });
const { page } = t;
blurPrivate(t);
await menuTo(t, 'Project', '/manage-project', { sub: 'Under Project Setting, on the left.' });
const row = page.locator('main tbody tr').filter({ hasText: 'Kuching Logistics Annex' }).first();
const manage = row.locator('a').filter({ hasText: 'Manage' });
await t.shot('Click Manage', manage, { sub: 'Open the project you want to change.' });
await Promise.all([page.waitForURL(/\/executors\/\d+\/project/, { timeout: 30000, waitUntil: 'commit' }), manage.click()]);
await t.settle(1500);
const team = page.locator('main h3').filter({ hasText: 'Inspector & Contractor' }).first().locator('xpath=ancestor::*[self::section or self::div][contains(@class,"rounded")][1]');
await t.shot('Who works on it', team, { sub: 'The inspector and the contractor of this project.', noTap: true });
await t.shot('Click + Assign', page.locator('main button').filter({ hasText: '+ Assign' }).first(), { sub: 'Add another inspector or contractor.' });
await t.shot('Edit or Remove', page.locator('main tbody tr').first().locator('td').last(), { sub: 'Change the notes, or take someone off the project.', noTap: true });
await page.evaluate(() => { window.scrollTo(0, 0); document.querySelector('main')?.scrollTo(0, 0); }); // the admin pages scroll inside <main>
await page.waitForTimeout(300);
await t.shot('Click Edit project', page.locator('main button').filter({ hasText: 'Edit project' }).first(), { sub: 'Name, location, dates and status.', noScroll: true });
const end = page.locator('main button').filter({ hasText: /Set inactive|Delete project/ }).first();
await t.shot('Work finished?', end, { sub: 'A project with records is set inactive, not deleted. Its records stay.', final: true, noScroll: true });
await t.finish();

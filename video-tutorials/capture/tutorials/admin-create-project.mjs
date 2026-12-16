// Company Admin: create a project and give it an inspector and a contractor. node tutorials/admin-create-project.mjs
import { startTutorial, SUBMIT } from '../lib.mjs';
import { blurPrivate, menuTo } from './shared/admin.mjs';

const NAME = 'Demo Batu Kawa Depot';
const t = await startTutorial('admin-create-project', 'admin', { web: true });
const { page } = t;
blurPrivate(t);
await menuTo(t, 'Project', '/manage-project');
const create = page.locator('main button').filter({ hasText: 'Create Project' }).first();
await t.shot('Click Create Project', create);
await create.click();
await page.waitForTimeout(800);
const field = (n) => page.locator(`[name="${n}"]`).first();
await t.shot('Project name and location', field('name'));
await field('name').fill(NAME);
await field('location').fill('Jalan Batu Kawa, Kuching');
await field('start_date').fill('15/12/2026');
await field('end_date').fill('30/06/2027');
await page.keyboard.press('Tab');
await t.shot('Start and end dates', field('start_date'), { sub: 'The project timeline is counted from these dates.' });
await field('status').selectOption({ label: 'In Progress' });
await field('project_type_id').selectOption({ label: 'Building' });
await t.shot('Status and type', field('status'), { sub: 'In Progress for a project that has started.' });
await field('inspector_id').selectOption({ label: 'Farid Hakim' });
await field('contractor_id').selectOption({ label: 'Borneo Siteworks' });
await t.shot('Pick the inspector and contractor', field('inspector_id'), { sub: 'They can see the project right away. Add more later with + Assign.' });
const save = page.locator('form button[type=submit], [role=dialog] button[type=submit]').filter({ hasText: 'Create Project' }).last();
await t.shot('Click Create Project', save);
if (SUBMIT) {
    await save.click();
    await t.settle(2000);
    const row = page.locator('main tr').filter({ hasText: NAME }).first();
    await t.shot('Done! Project created', row, { sub: 'Click Manage to edit it or assign more people.', final: true, keepToast: true, noTap: true });
}
await t.finish();

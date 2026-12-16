// Company Admin: employee seats, and editing an employee (saves the same details again). node tutorials/admin-employees.mjs
import { startTutorial, SUBMIT } from '../lib.mjs';
import { blurPrivate, menuTo } from './shared/admin.mjs';

const t = await startTutorial('admin-employees', 'admin', { web: true });
const { page } = t;
blurPrivate(t);
await menuTo(t, 'Employee', '/manage-employee');
const seat = page.getByText('1st Tier', { exact: false }).first().locator('xpath=ancestor::div[contains(., "seats used")][1]');
await t.shot('One card per role', seat, { sub: 'Manager approves, Supervisor verifies, Inspector creates. Each shows its seats.', noTap: true });
const add = page.locator('main button').filter({ hasText: 'Add New Staff' }).first();
await t.shot('Add New Staff', add, { sub: 'Name, e-mail, role and phone. The first password is the phone number.' });
const slot = page.locator('main a').filter({ hasText: /Add .* Slot/ }).first();
await t.shot('No seats left?', slot, { sub: 'Add New Staff turns grey when every seat is used. Add a slot first.' });
const edit = page.locator('tbody button[title="Edit"], tbody button[aria-label="Edit"]').first();
await t.shot('Click the pencil to edit', edit, { sub: 'Change a name, role or phone number.' });
await edit.click();
await page.waitForTimeout(700);
const save = page.locator('tbody button').filter({ hasText: /^\s*Save\s*$/ }).first();
const row = save.locator('xpath=ancestor::tr[1]');
await t.shot('Change the details', row.locator('input').first(), { sub: 'Edit right in the row.' });
await t.shot('Click Save', save);
if (SUBMIT) {
    await save.click();
    await t.settle(1500);
    await t.shot('Done! Saved', page.locator('tbody tr').first(), { sub: 'Remove someone who left with the red bin.', final: true, keepToast: true, noTap: true });
}
await t.finish();

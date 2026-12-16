// Contractor leader: edit a staff member, then remove one.
// Uses "Demo Ali Rahman" from contractor-register-staff.mjs: the video edits his role, then removes him.
// node tutorials/contractor-edit-remove-staff.mjs            dry run (stops before saving)
// node tutorials/contractor-edit-remove-staff.mjs --submit   saves the edit and removes him
import { startTutorial, SUBMIT, dialogConfirm } from '../lib.mjs';

const WHO = 'Demo Ali Rahman';
const t = await startTutorial('contractor-edit-remove-staff', 'contractor-leader');
const { page } = t;
const tab = (name) => page.locator('nav.fixed button').filter({ hasText: name }).first();
const card = () => page.locator('main').getByText(WHO, { exact: true }).first()
    .locator('xpath=ancestor::*[self::div or self::li][.//button[normalize-space()="Edit"]][1]');

await t.shot('Tap Staff', tab('Staff'), { sub: 'Find the worker in your list.', noScroll: true });
await tab('Staff').click();
await t.settle(700);
const search = page.locator('main input[type=search]');
await t.shot('Search by name', search, { sub: 'Or scroll the list. Name, phone, email or role all work.' });
await search.fill('Ali');
await page.waitForTimeout(600);

const edit = card().locator('button:has-text("Edit")').first();
await t.shot('Tap Edit', edit, { sub: 'Tap the card itself to see all their details.' });
await edit.click();
await page.waitForTimeout(600);
const role = page.locator('input[placeholder^="e.g. Supervisor"]');
await t.shot('Change what is wrong', role, { sub: 'Name, phone, email and role can be changed.' });
await role.fill('Scaffolder');
const save = page.locator('button[type=submit]:has-text("Save changes")');
await t.shot('Tap Save changes', save);

if (SUBMIT) {
    await save.click();
    await t.settle(2500);
} else {
    await page.locator('button[aria-label="Close"]').first().click().catch(() => {});
    await page.waitForTimeout(400);
}

const del = card().locator('button:has-text("Delete")').first();
await t.shot('To remove someone, tap Delete', del, { sub: 'For a worker who left the company or was added by mistake.' });
await del.click();
await page.waitForTimeout(900);
await t.shot('Tap Yes, remove', dialogConfirm(page), { sub: 'This cannot be undone.', noScroll: true });

if (SUBMIT) {
    await dialogConfirm(page).click();
    await t.settle(1500);
    await page.locator('main input[type=search]').fill('');
    await t.settle(800);
    await t.shot('Done! Worker removed', page.locator('main h2:has-text("Your staff")').first(), {
        sub: 'They no longer appear in your staff list or attendance.',
        final: true,
    });
}

await t.finish();

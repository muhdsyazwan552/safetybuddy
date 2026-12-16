// Contractor leader: submit today's attendance (tick who worked; hours are worked out by the system).
// node tutorials/contractor-attendance.mjs            dry run, nothing saved
// node tutorials/contractor-attendance.mjs --submit   saves today's attendance for real
import { startTutorial, SUBMIT, dialogConfirm } from '../lib.mjs';

const t = await startTutorial('contractor-attendance', 'contractor-leader');
const { page } = t;
const tab = (name) => page.locator('nav.fixed button').filter({ hasText: name }).first();

await t.shot('Tap Attendance', tab('Attendance'), { sub: 'Do this at the end of each work day.', noScroll: true });
await tab('Attendance').click();
await t.settle(900);

const project = page.locator('main select').filter({ has: page.locator('option') }).first();
await t.shot('Choose the project', project, { sub: 'The site where your team worked.' });
await project.selectOption({ index: 0 });
await t.settle(500);
// a day that was already submitted opens with everyone ticked; start from empty (not filmed)
const clear = page.locator('main button:has-text("Clear all")');
await page.locator('main button:has-text("Tick all"), main button:has-text("Clear all")').first().waitFor({ timeout: 30000 });
if (await clear.isVisible()) {
    await clear.click();
    await page.waitForTimeout(400);
}
const date = page.locator('main input[placeholder="dd/mm/yyyy"]').first();
await t.shot('Check the date', date, { sub: 'Today is filled in. Pick another day if you are catching up.' });

const all = page.locator('main button:has-text("Tick all")');
await t.shot('Tick who worked', all, { sub: 'Tap Tick all, or tick each person. Search helps in a big team.' });
await all.click();
await page.waitForTimeout(500);
const submit = page.locator('main button:has-text("Submit attendance")');
await t.shot('Check the total, then Submit', submit, { sub: 'Workers × 8 hours = manhours, counted for you.' });
await submit.click();
await page.waitForTimeout(700);
await t.shot('Tap Submit attendance', dialogConfirm(page), { sub: 'Confirm the day.', noScroll: true });

if (SUBMIT) {
    await dialogConfirm(page).click();
    await t.settle(1800);
    const saved = page.locator('main').getByText('Saved attendance').first();
    await t.shot('Done! Attendance saved', saved.locator('xpath=ancestor::div[contains(@class,"rounded")][1]'), {
        sub: 'It shows under Saved attendance. Tap Edit there to correct a day.',
        final: true,
    });
}

await t.finish();

// Manager: approve a toolbox talk & inspection that the Supervisor has verified.
// node tutorials/manager-approve-visit.mjs [--submit]
import { startTutorial, SUBMIT } from '../lib.mjs';

const t = await startTutorial('manager-approve-visit', 'manager');
const { page } = t;

const todo = page.locator('a[href="/review/visits?status=verified"]').first();
await t.shot('Tap "to approve"', todo, { sub: 'On Home, under Needs your approval.' });
await todo.click();
await t.settle(700);
const card = page.locator('main button').filter({ hasText: 'Inspector' }).filter({ hasText: 'VERIFIED' }).first();
await t.shot('Tap the visit', card, { sub: 'Verified means the Supervisor has checked it.' });
await card.click();
await page.waitForTimeout(500);
const details = page.locator('main a').filter({ hasText: 'View full details' }).first();
await t.shot('Tap View full details', details);
await Promise.all([page.waitForURL(/\/review\/visits\/talk-/, { timeout: 30000 }), details.click()]);
console.log('opened', page.url());
await t.settle(800);
const progress = page.locator('section[aria-label="Review progress"]').first();
await t.shot('Check it was verified', progress, { sub: 'Scroll down to check the toolbox talk, inspections and photos.', noTap: true });
const approve = page.locator('main button').filter({ hasText: 'Approve toolbox talk' }).first();
await t.shot('Tap Approve', approve, { sub: 'One tap approves the toolbox talk and its inspections.' });

if (SUBMIT) {
    await approve.click();
    await t.settle(1500);
    const done = page.locator('main').getByText(/approved/i).first();
    await t.shot('Done! Approved', done, { sub: 'The record is complete. The daily report for the contractor is made from it.', final: true, keepToast: true });
}
await t.finish();

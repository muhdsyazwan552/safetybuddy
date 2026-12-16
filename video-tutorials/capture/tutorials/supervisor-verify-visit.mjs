// Supervisor: verify a toolbox talk & inspection before the Manager approves it.
// node tutorials/supervisor-verify-visit.mjs [--submit]
import { startTutorial, SUBMIT } from '../lib.mjs';

const t = await startTutorial('supervisor-verify-visit', 'supervisor');
const { page } = t;

const todo = page.locator('a[href="/review/visits?status=pending_verification"]').first();
await t.shot('Tap "to verify"', todo, { sub: 'On Home, under Needs your verification.' });
await todo.click();
await t.settle(700);
const card = page.locator('main button').filter({ hasText: 'Inspector' }).filter({ hasText: 'PENDING VERIFICATION' }).filter({ hasText: '1 inspection' }).first();
await t.shot('Tap the visit', card, { sub: 'Pending verification means it is waiting for you.' });
await card.click();
await page.waitForTimeout(1000); // let the card finish opening
const details = page.locator('main a').filter({ hasText: 'View full details' }).first();
await t.shot('Tap View full details', details);
await Promise.all([page.waitForURL(/\/review\/visits\/talk-/, { timeout: 30000, waitUntil: 'commit' }), details.click()]);
console.log('opened', page.url());
await t.settle(800);
const progress = page.locator('section[aria-label="Review progress"]').first();
await t.shot('Check the record', progress, { sub: 'Scroll down to check the toolbox talk, inspections and photos.', noTap: true });
const approve = page.locator('main button').filter({ hasText: 'Verify toolbox talk' }).first();
await t.shot('Tap Verify', approve, { sub: 'One tap verifies the toolbox talk and its inspections.' });

if (SUBMIT) {
    await approve.click();
    await t.settle(1500);
    const done = page.locator('section[aria-label="Review progress"]').first();
    await t.shot('Done! Verified', done, { sub: 'It now waits for the Manager to approve.', final: true, keepToast: true });
}
await t.finish();

// Supervisor: return a toolbox talk & inspection to the inspector with a reason.
// node tutorials/supervisor-return-visit.mjs [--submit]
import { startTutorial, SUBMIT } from '../lib.mjs';
import { navTab } from './shared/review.mjs';

const t = await startTutorial('supervisor-return-visit', 'supervisor');
const { page } = t;

const insp = navTab(page, 'Insp');
await t.shot('Tap Insp', insp, { noScroll: true });
await insp.click();
await t.settle(700);
const filter = page.locator('main button').filter({ hasText: /^Pending verification/ }).first();
await t.shot('Pick a status', filter, { sub: 'Records waiting for you to verify.' });
// the filter tap is unreliable while the list loads; open the same filtered list by its address
await page.goto(t.url('/review/visits?status=pending_verification'));
await t.settle(900);
const card = page.locator('main button').filter({ hasText: 'Inspector' }).filter({ hasText: 'PENDING VERIFICATION' }).last(); // the oldest, so the verify video keeps the newest
await t.shot('Tap the visit', card);
await card.click();
await page.waitForTimeout(1000); // let the card finish opening
const details = page.locator('main a').filter({ hasText: 'View full details' }).first();
await t.shot('Tap View full details', details);
await Promise.all([page.waitForURL(/\/review\/visits\/talk-/, { timeout: 30000, waitUntil: 'commit' }), details.click()]);
console.log('opened', page.url());
await t.settle(800);
const reason = page.locator('main input[placeholder^="Reason"]').first();
await t.shot('Write what must be fixed', reason, { sub: 'The inspector sees this reason.' });
await reason.fill('PPE photo is not clear. Please retake it and resubmit.');
const ret = page.locator('main button').filter({ hasText: 'Return to inspector' }).first();
await t.shot('Tap Return to inspector', ret);

if (SUBMIT) {
    await ret.click();
    await t.settle(1500);
    const done = page.locator('section[aria-label="Review progress"]').first();
    await t.shot('Done! Sent back', done, { sub: 'It shows as Returned. The inspector fixes it and sends it again.', final: true, keepToast: true });
}
await t.finish();

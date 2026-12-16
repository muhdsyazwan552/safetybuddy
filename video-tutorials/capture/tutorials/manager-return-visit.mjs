// Manager: return a toolbox talk & inspection to the inspector with a reason.
// node tutorials/manager-return-visit.mjs [--submit]
import { startTutorial, SUBMIT } from '../lib.mjs';
import { navTab } from './shared/review.mjs';

const t = await startTutorial('manager-return-visit', 'manager');
const { page } = t;

const insp = navTab(page, 'Insp');
await t.shot('Tap Insp', insp, { noScroll: true });
await insp.click();
await t.settle(700);
const filter = page.locator('main button').filter({ hasText: /^Pending verification/ }).first();
await t.shot('Pick a status', filter, { sub: 'You can return anything that is not approved yet.' });
await filter.click();
await t.settle(700);
const card = page.locator('main button').filter({ hasText: 'Inspector' }).filter({ hasText: 'PENDING VERIFICATION' }).first();
await t.shot('Tap the visit', card);
await card.click();
await page.waitForTimeout(500);
const details = page.locator('main a').filter({ hasText: 'View full details' }).first();
await t.shot('Tap View full details', details);
await Promise.all([page.waitForURL(/\/review\/visits\/talk-/, { timeout: 30000 }), details.click()]);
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
    const done = page.locator('main').getByText(/returned/i).first();
    await t.shot('Done! Sent back', done, { sub: 'It shows as Returned. The inspector fixes it and sends it again.', final: true, keepToast: true });
}
await t.finish();

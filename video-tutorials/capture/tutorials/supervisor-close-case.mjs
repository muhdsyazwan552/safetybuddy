// Supervisor: close an NC / CC case after the contractor's reply. node tutorials/supervisor-close-case.mjs [--submit]
import { startTutorial, SUBMIT } from '../lib.mjs';
import { navTab } from './shared/review.mjs';

const CASE = 'SBT/CC/004';
const t = await startTutorial('supervisor-close-case', 'supervisor');
const { page } = t;

const tab = navTab(page, 'NC / CC');
await t.shot('Tap NC / CC', tab, { noScroll: true });
await tab.click();
await t.settle(700);
const filter = page.locator('main button').filter({ hasText: /^For review/ }).first();
await t.shot('Tap For review', filter, { sub: 'Cases the contractor has replied to.' });
await filter.click();
await t.settle(700);
const card = page.locator('main button').filter({ hasText: CASE }).first();
await t.shot('Tap the case', card);
await card.click();
await page.waitForTimeout(1000); // let the card finish opening
const details = page.locator('main a').filter({ hasText: /view full details/i }).first();
await details.waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
if (await details.count()) {
    await t.shot('Tap View full details', details);
    await Promise.all([page.waitForURL(/\/review\/cases\//, { timeout: 30000, waitUntil: 'commit' }), details.click()]);
    console.log('opened', page.url());
}
await t.settle(800);
const photo = page.locator('main button[aria-label*="Corrective action photo"]').first();
await t.shot('Check the contractor\'s reply', photo, { sub: 'Read what they did and open the photo of the fix.', noTap: true });
const comment = page.locator('main input[placeholder^="Comment"]').first();
await t.shot('Add a comment', comment, { sub: 'Optional when you close. Needed if you return it.' });
await comment.fill('Checked on site. All workers are wearing their helmets.');
const close = page.locator('main button').filter({ hasText: 'Close case' }).first();
await t.shot('Tap Close case', close, { sub: 'Not fixed? Tap Return to subcon instead.' });

if (SUBMIT) {
    await close.click();
    await t.settle(1500);
    const done = page.locator('section[aria-label="Case progress"]').first();
    await t.shot('Done! Case closed', done, { sub: 'The contractor sees it as Closed.', final: true, keepToast: true });
}
await t.finish();

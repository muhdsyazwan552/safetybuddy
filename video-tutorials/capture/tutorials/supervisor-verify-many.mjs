// Supervisor: verify several contractor workers at once. node tutorials/supervisor-verify-many.mjs [--submit]
import { startTutorial, SUBMIT } from '../lib.mjs';
import { openMore } from './shared/review.mjs';

const WORKERS = ['Demo Rahim Bakar', 'Demo Kumar Selvam', 'Demo Jenny Lau'];
const t = await startTutorial('supervisor-verify-many', 'supervisor');
const { page } = t;
page.on('dialog', (d) => d.accept()); // "Verify 3 staff as supervisor?"

const item = await openMore(t, 'Staff approval', { sub: 'New contractor workers wait in Staff approval.' });
await t.shot('Tap Staff approval', item);
await item.click();
await t.settle(800);
const tick = (who) => page.locator('main a').filter({ hasText: who }).first().locator('xpath=ancestor::*[.//input[@type="checkbox"]][1]').locator('input[type=checkbox]').first();
await t.shot('Tick the workers', tick(WORKERS[0]), { sub: 'Or tap Select all to tick everyone on the list.' });
for (const w of WORKERS) await tick(w).check();
await page.waitForTimeout(400);
const approve = page.locator('main button').filter({ hasText: 'Verify selected' }).first();
await t.shot('Tap Verify selected', approve, { sub: 'Then tap OK to confirm.' });

if (SUBMIT) {
    await approve.click();
    await t.settle(1800);
    const tabs = page.locator('main button').filter({ hasText: /^Verified by me/ }).first();
    await tabs.click();
    await t.settle(800);
    const first = page.locator('main a').filter({ hasText: WORKERS[0] }).first().locator('xpath=ancestor::*[.//input[@type="checkbox"] or .//button][1]');
    await t.shot('Done! All verified', page.locator('main a').filter({ hasText: WORKERS[0] }).first(), { sub: 'They move to Verified by me. Once the Manager approves too, each is Active.', final: true, keepToast: true });
}
await t.finish();

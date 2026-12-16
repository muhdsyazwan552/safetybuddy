// Supervisor: verify one new contractor worker. node tutorials/supervisor-verify-worker.mjs [--submit]
import { startTutorial, SUBMIT } from '../lib.mjs';
import { openMore } from './shared/review.mjs';

const WORKER = 'Demo Siti Aminah';
const t = await startTutorial('supervisor-verify-worker', 'supervisor');
const { page } = t;

const item = await openMore(t, 'Staff approval', { sub: 'New contractor workers wait in Staff approval.' });
await t.shot('Tap Staff approval', item);
await item.click();
await t.settle(800);
const name = page.locator('main a').filter({ hasText: WORKER }).first();
await t.shot('Tap the worker\'s name', name, { sub: 'To verify shows the workers waiting for you.' });
await name.click();
await t.settle(800);
const passport = page.locator('main').getByText(/read and agreed|briefed this worker/i).first();
await t.shot('Check the details and Safety Passport', passport, { sub: 'Scroll down and open a topic to see what the worker agreed to.', noTap: true });
const approve = page.locator('main button').filter({ hasText: 'Verify as supervisor' }).first();
await t.shot('Tap Verify as supervisor', approve);

if (SUBMIT) {
    await approve.click();
    await t.settle(1500);
    const box = page.locator('main h2').filter({ hasText: /approval/i }).first().locator('xpath=ancestor::section[1]');
    await t.shot('Done! Verified by you', box, { sub: 'The Manager has approved too, so the worker is now Active.', final: true, keepToast: true });
}
await t.finish();

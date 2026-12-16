// Manager: approve one new contractor worker. node tutorials/manager-approve-worker.mjs [--submit]
import { startTutorial, SUBMIT } from '../lib.mjs';
import { openMore } from './shared/review.mjs';

const WORKER = 'Demo Siti Aminah';
const t = await startTutorial('manager-approve-worker', 'manager');
const { page } = t;

const item = await openMore(t, 'Staff approval', { sub: 'New contractor workers wait in Staff approval.' });
await t.shot('Tap Staff approval', item);
await item.click();
await t.settle(800);
const name = page.locator('main a').filter({ hasText: WORKER }).first();
await t.shot('Tap the worker\'s name', name, { sub: 'To approve shows the workers waiting for you.' });
await name.click();
await t.settle(800);
const passport = page.locator('main').getByText(/read and agreed|briefed this worker/i).first();
await t.shot('Check the details and Safety Passport', passport, { sub: 'Scroll down and open a topic to see what the worker agreed to.', noTap: true });
const approve = page.locator('main button').filter({ hasText: 'Approve as manager' }).first();
await t.shot('Tap Approve as manager', approve);

if (SUBMIT) {
    await approve.click();
    await t.settle(1500);
    const box = page.locator('main h2').filter({ hasText: /approval/i }).first().locator('xpath=ancestor::section[1]');
    await t.shot('Done! Approved by you', box, { sub: 'The worker becomes Active when the Supervisor has approved too.', final: true, keepToast: true });
}
await t.finish();

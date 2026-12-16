// General: My profile on a phone (the demo Inspector): details and a new password. Saves nothing.
import { startTutorial } from '../lib.mjs';
import { blurPrivate } from './shared/admin.mjs';

const t = await startTutorial('general-my-profile', 'inspector');
const { page } = t;
blurPrivate(t);
const blur = t.beforeShot;
// the phone number too, whatever it is: it can be the first password
t.beforeShot = async (pg) => { await blur(pg); await pg.evaluate(() => document.querySelectorAll('input[type=tel]').forEach((el) => { el.style.filter = 'blur(6px)'; })); };

const me = page.getByRole('link', { name: 'My profile' });
await t.shot('Tap your initial', me, { sub: 'Top right. It opens My profile.', noScroll: true });
await Promise.all([page.waitForURL((u) => u.pathname === '/profile'), me.click()]);
await t.settle(1000);
const card = (title) => page.locator('h2').filter({ hasText: title }).first().locator('xpath=ancestor::*[.//button[@type="submit"]][1]');
await t.shot('Your details', card('Personal profile'), { sub: 'Change your name or phone, then Save changes. The e-mail is your login.', noTap: true });
const field = (label) => page.locator('label').filter({ hasText: label }).first().locator('xpath=following::input[1]');
await t.shot('Change your password', field('CURRENT PASSWORD'), { sub: 'Type your current password first.' });
await t.shot('Then the new one, twice', field('NEW PASSWORD'), { sub: 'New password, then Confirm new password.' });
await t.shot('Tap Update password', page.getByRole('button', { name: 'Update password' }), { sub: 'Use it the next time you sign in.', final: true });
await t.finish();

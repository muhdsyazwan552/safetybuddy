// General: sign in on a phone (the demo Inspector). The e-mail is blurred. node tutorials/general-sign-in.mjs
import { startTutorial, creds } from '../lib.mjs';
import { blurPrivate } from './shared/admin.mjs';

const t = await startTutorial('general-sign-in', 'guest', { start: '/login' });
const { page } = t;
blurPrivate(t);
const a = creds.accounts.inspector;

const email = page.locator('#email');
await email.fill(a.email);
await t.shot('Enter your e-mail', email, { sub: 'The one your Company Admin registered.' });
const pass = page.locator('#password');
await pass.fill(a.password);
await t.shot('Enter your password', pass, { sub: 'First time? It is your phone number, e.g. 012-345 6789.' });
await t.shot('Forgot it?', page.locator('a[href="/forgot-password"]'), { sub: 'Get a temporary password by e-mail.', noTap: true });
const go = page.getByRole('button', { name: 'Sign in' });
await t.shot('Tap Sign in', go, {});
await Promise.all([page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 30000 }), go.click()]);
await t.settle(1500);
await t.shot("You're in", null, { sub: 'You see the screens for your role.', final: true, noTap: true, noScroll: true });
await t.finish();

// General: forgot password on a phone. Stops before Send (no e-mail is sent). node tutorials/general-forgot-password.mjs
import { startTutorial, creds } from '../lib.mjs';
import { blurPrivate } from './shared/admin.mjs';

const t = await startTutorial('general-forgot-password', 'guest', { start: '/login' });
const { page } = t;
blurPrivate(t);

const link = page.locator('a[href="/forgot-password"]');
await t.shot('Tap Forgot password?', link, { sub: 'Below the password on the sign-in page.' });
await Promise.all([page.waitForURL((u) => u.pathname === '/forgot-password'), link.click()]);
await t.settle(800);
const email = page.locator('input[type=email]').first();
await email.fill(creds.accounts.inspector.email);
await t.shot('Enter your e-mail', email, { sub: 'The one you sign in with.' });
await t.shot('Tap Send temporary password', page.getByRole('button', { name: 'Send temporary password' }), { sub: 'It works for 30 minutes. Check your spam folder too.', final: true });
await t.finish();

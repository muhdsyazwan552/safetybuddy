// General: register a company, on a computer. Fills the form with made-up details and stops before
// Create account (no company is created). node tutorials/general-register.mjs
import { startTutorial } from '../lib.mjs';

const t = await startTutorial('general-register', 'guest', { web: true });
const { page } = t;

const start = page.locator('header a[href="/register-view"], nav a[href="/register-view"]').filter({ hasText: 'Get started' }).first();
await t.shot('Click Get started', start, { sub: 'Top right of the home page.', noScroll: true });
await Promise.all([page.waitForURL((u) => u.pathname === '/register-view'), start.click()]);
await t.settle(1000);

const fill = async (sel, value, caption, sub) => {
    const el = page.locator(sel).first();
    await el.fill(value);
    await t.shot(caption, el, { sub });
};
await fill('input[name=name]', 'Kenyalang Builders Sdn Bhd', 'Your company name', 'As it should appear on reports.');
await fill('input[name=phone]', '012-345 6789', 'Contact number', 'One free trial per phone number.');
await fill('input[name=email]', 'admin@kenyalang.example', 'Your work e-mail', 'You sign in with it. We send a link to verify it.');
await fill('textarea[name=address], input[name=address]', 'Lot 12, Jalan Datuk Abang Abdul Rahim, 93450 Kuching, Sarawak', 'Company address', 'Where your company is based.');
const pass = 'Demo-' + Math.random().toString(36).slice(2, 10);
await page.locator('input[name=password]').fill(pass);
await page.locator('input[name=password_confirmation]').fill(pass);
await t.shot('Choose a password', page.locator('input[name=password]'), { sub: 'At least 8 characters, typed twice.' });
const agree = page.locator('input[type=checkbox]').first();
await agree.check();
await t.shot('Agree to the terms', agree.locator('xpath=ancestor::*[.//a[contains(@href,"/terms")]][1]'), { sub: 'Read the Terms of Service and Privacy Policy.' });
await t.shot('Click Create account', page.getByRole('button', { name: 'Create account' }), { sub: 'Verify your e-mail, sign in, then start your free trial.', final: true });
await t.finish();

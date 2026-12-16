// General: from the first registration to paying by WhatsApp. A new company registers, verifies its
// e-mail, signs in, buys a package and places the order, then pays by WhatsApp and sends the receipt.
//
// This one CHANGES DATA, on purpose (agreed with the project owner): it registers a test company
// "Kenyalang Builders Sdn Bhd" (admin@kenyalang.example, a reserved test domain) and places one real
// package order, so the screens are the real ones. The e-mails go to that test address only.
// tools/test-company.php deletes the company, its user and its order at the start and at the end.
// The WhatsApp chat and the bank receipt are drawn (shared/mock.mjs): nothing is sent on WhatsApp.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { startTutorial, creds } from '../lib.mjs';
import { show, chatHtml, receiptHtml } from './shared/mock.mjs';

const PHP = 'C:/laragon/bin/php/php-8.4.17-Win32-vs17-x64/php.exe';
const EMAIL = 'admin@kenyalang.example';
const COMPANY = 'Kenyalang Builders Sdn Bhd';
const tool = (...args) => execFileSync(PHP, ['tools/test-company.php', ...args], { encoding: 'utf8' }).trim();
const cleanup = () => console.log(tool('cleanup', EMAIL, '--yes'));
cleanup(); // a run that stopped half way may have left one

const t = await startTutorial('general-pay-whatsapp', 'guest', { web: true });
const { page } = t;
try {
    // 1. register
    const start = page.locator('header a[href="/register-view"], nav a[href="/register-view"]').filter({ hasText: 'Get started' }).first();
    await t.shot('Click Get started', start, { sub: 'Top right of the Safety Buddy home page.', noScroll: true });
    await Promise.all([page.waitForURL((u) => u.pathname === '/register-view'), start.click()]);
    await t.settle(1000);
    await page.fill('input[name=name]', COMPANY);
    await page.fill('input[name=phone]', '012-555 ' + String(1000 + Math.floor(Math.random() * 8999)));
    await page.fill('input[name=email]', EMAIL);
    await page.fill('textarea[name=address], input[name=address]', 'Lot 12, Jalan Datuk Abang Abdul Rahim, 93450 Kuching, Sarawak');
    const pass = 'Demo-' + Math.random().toString(36).slice(2, 10);
    await page.fill('input[name=password]', pass);
    await page.fill('input[name=password_confirmation]', pass);
    await page.locator('input[type=checkbox]').first().check();
    await t.shot('Fill in your company details', page.locator('input[name=name]').locator('xpath=ancestor::form[1]'), { sub: 'Company name, phone, work e-mail, address and a password. Tick the terms.', noTap: true });
    const create = page.getByRole('button', { name: 'Create account' });
    await t.shot('Click Create account', create, {});
    await Promise.all([page.waitForURL(/verify-email/, { timeout: 30000 }), create.click()]);
    await t.settle(1200);

    // 2. verify the e-mail: the link the e-mail carries, made by the app itself
    await t.shot('Check your inbox', page.getByText('We sent a verification link', { exact: false }).first(), { sub: 'We send a link to your e-mail. It works for 60 minutes.', noTap: true });
    await page.goto(creds.baseUrl + tool('verify-url', EMAIL, creds.baseUrl), { waitUntil: 'networkidle' });
    await t.settle(800);
    await t.shot('Click the link in the e-mail', page.getByText('Email verified', { exact: false }).first(), { sub: 'Your e-mail is verified. Now sign in.', noTap: true });

    // 3. sign in
    await page.fill('#email', EMAIL);
    await page.fill('#password', pass);
    const signIn = page.locator('button[type=submit]');
    await t.shot('Sign in', signIn, { sub: 'With the e-mail and password you just chose.' });
    await Promise.all([page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 30000 }), signIn.click()]);
    await t.settle(1500);

    // 4. buy a package
    const plan = page.getByRole('button', { name: /Buy a plan/ });
    await t.shot('Choose Buy a plan', plan, { sub: 'Or try Safety Buddy first with the 3-day free trial.' });
    await plan.click();
    await t.settle(1200);
    const starter = page.locator('h3', { hasText: 'Starter' }).locator('xpath=ancestor::*[.//button[contains(.,"Buy Now")]][1]');
    const buy = starter.getByRole('button', { name: /Buy Now/ });
    await t.shot('Click Buy Now on a package', buy, { sub: 'Compare the users and features of each package first.' });
    await buy.click();
    await page.waitForTimeout(1200);
    const place = page.getByRole('button', { name: 'Place Order' });
    await t.shot('Check, then click Place Order', place, { sub: 'The package and the total to pay are shown above. Nothing is sent before this.' });
    await place.click();
    await page.getByText('Your order number').first().waitFor({ timeout: 30000 });
    await t.settle(2000);
    await page.evaluate(() => window.scrollTo(0, 0));

    const label = page.getByText('Your order number').first();
    const card = label.locator('xpath=ancestor::section[1]');
    const orderNo = (await label.locator('xpath=following-sibling::p[1]').innerText()).trim();
    await t.shot('Your order number', label.locator('xpath=..'), { sub: 'The order is waiting for payment. Quote this number when you pay.', noTap: true });
    const wa = card.locator('a[href^="https://wa.me"]').first();
    const message = decodeURIComponent((await wa.getAttribute('href')).split('text=')[1]);
    const amount = message.match(/Amount: RM ([\d,.]+)/)[1];
    await t.shot('Click 016-8865619 to pay by WhatsApp', wa, { sub: 'Under What to do next. WhatsApp opens with your order filled in.' });

    // 5. WhatsApp and the receipt (drawn)
    const order = { message, amount, orderNo, company: COMPANY };
    const back = page.url();
    await show(page, chatHtml({ ...order, stage: 'draft' }));
    await t.shot('Your order is filled in', page.locator('#compose'), { sub: 'Check the chat is with Safety Buddy, 016-886 5619, then press Send.', noScroll: true });
    await show(page, chatHtml({ ...order, stage: 'reply' }));
    await t.shot('Safety Buddy replies with how to pay', page.locator('#bank').locator('xpath=..'), { sub: 'Pay the exact amount, with your order number as the reference.', noTap: true, noScroll: true });
    const now = new Date();
    const date = `${now.getDate()} ${now.toLocaleString('en-GB', { month: 'short' })} ${now.getFullYear()}, 10:42`;
    const money = Number(amount.replace(/,/g, '')).toLocaleString('en-MY', { minimumFractionDigits: 2 });
    await show(page, receiptHtml({ ...order, amount: money, date }));
    // the same picture, kept as an example receipt for the FAQ / support team
    const sample = path.resolve('..', '..', 'docs', 'videos', 'samples');
    fs.mkdirSync(sample, { recursive: true });
    await page.locator('#receipt').screenshot({ path: path.join(sample, 'sample-payment-receipt.png') });
    await t.shot('Keep the receipt from your bank', page.locator('#receipt'), { sub: 'Example only. It shows the amount, the date and your order number.', noTap: true, noScroll: true });
    await show(page, chatHtml({ ...order, stage: 'receipt' }));
    await t.shot('Send the receipt in the same chat', page.locator('#att').locator('xpath=..'), { sub: 'A screenshot or a PDF is fine.', noTap: true, noScroll: true });

    // 6. back in Safety Buddy: what happens next
    await page.goto(back);
    await t.settle(1500);
    const next = page.getByText('What to do next').first().locator('xpath=..');
    await t.shot('We confirm, then your package starts', next, { sub: 'Once we confirm your payment, your package is activated and you can start.', final: true, noTap: true });
    await t.finish();
} finally {
    cleanup();
}

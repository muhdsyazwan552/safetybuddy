// Company Admin: update the company profile. Nothing is changed. node tutorials/admin-company-details.mjs
import { startTutorial } from '../lib.mjs';
import { blurPrivate } from './shared/admin.mjs';

const t = await startTutorial('admin-company-details', 'admin', { web: true });
const { page } = t;
blurPrivate(t, { wide: true }); // the company's own phone and e-mail too
const logo = page.getByRole('button', { name: 'Open company settings menu' });
await t.shot('Click your logo', logo, { sub: 'At the top right of every page.', noScroll: true });
await logo.click();
await page.waitForTimeout(500);
const settings = page.locator('button:visible, a:visible').filter({ hasText: /^\s*Settings\s*$/ }).first();
await t.shot('Click Settings', settings, { sub: 'Membership, Personal, Company and Security.', noScroll: true });
await settings.click();
await t.settle(1500);
const personal = page.locator('a:visible, button:visible').filter({ hasText: /^\s*Personal\s*$/ }).first();
await t.shot('Personal is about you', personal, { sub: 'Your own name and phone. Security changes your password.', noTap: true });
const company = page.locator('a:visible, button:visible').filter({ hasText: /^\s*Company\s*$/ }).first();
if (await company.count()) {
    await t.shot('Open Company', company);
    await company.click();
    await t.settle(800);
}
const logoBox = page.locator('button').filter({ hasText: 'Replace logo' }).first();
await t.shot('Your company logo', logoBox, { sub: 'Click Replace logo to change it. It shows on your reports and PDFs.', noTap: true });
const name = page.locator('xpath=//label[contains(translate(normalize-space(.), "abcdefghijklmnopqrstuvwxyz", "ABCDEFGHIJKLMNOPQRSTUVWXYZ"), "COMPANY NAME")]/following::input[1]').first();
await t.shot('Check the details', name, { sub: 'Company name, SSM number, phone, e-mail and address. The name can be changed only a few times.' });
const save = page.locator('button').filter({ hasText: 'Save company' }).first();
await t.shot('Click Save company', save, { sub: 'It works once you change something. Reports and PDFs then use the new details.', final: true });
await t.finish();

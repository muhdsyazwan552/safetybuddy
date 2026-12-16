// Company Admin: Settings > Membership and Manage Slot. Read only (nothing is bought).
import { startTutorial } from '../lib.mjs';
import { blurPrivate } from './shared/admin.mjs';

const t = await startTutorial('admin-membership', 'admin', { web: true });
const { page } = t;
blurPrivate(t);
const logo = page.getByRole('button', { name: 'Open company settings menu' });
await t.shot('Click your logo', logo, { sub: 'At the top right of every page.', noScroll: true });
await logo.click();
await page.waitForTimeout(500);
const settings = page.locator('button:visible, a:visible').filter({ hasText: /^\s*Settings\s*$/ }).first();
await t.shot('Click Settings', settings, { sub: 'It opens on Membership.', noScroll: true });
await settings.click();
await t.settle(1500);
const card = page.locator('main, body').getByText('CURRENT MEMBERSHIP', { exact: false }).first().locator('xpath=ancestor::*[self::section or self::div][contains(@class,"rounded")][1]');
await t.shot('Your package', card, { sub: 'Status, start and end dates, amount and time left.', noTap: true });
const slot = page.locator('a').filter({ hasText: 'Manage Slot' }).first();
await t.shot('Click Manage Slot', slot, {});
await Promise.all([page.waitForURL(/\/manage-package/, { timeout: 30000, waitUntil: 'commit' }), slot.click()]);
await t.settle(1500);
await t.shot('Need more people?', page.locator('h2').filter({ hasText: 'Extra Inspector slots' }).first().locator('xpath=ancestor::*[self::section or self::div][contains(@class,"rounded")][1]'), { sub: 'Buy extra Inspector or Contractor slots: choose how many, then Buy Now.', noTap: true });
await t.shot('Your slot purchases', page.locator('h2').filter({ hasText: 'Slot purchase history' }).first(), { sub: 'Every order and its status.', noTap: true });
await page.goto(t.url('/manage-package/payments'), { waitUntil: 'networkidle' });
await t.settle(800);
await t.shot('Payment history', page.locator('main, body').locator('h1, h2').first(), { sub: 'Every payment, with its receipt.', final: true, noTap: true });
await t.finish();

// General: check that a Training Provider is registered with Safety Buddy, and that the number or
// e-mail that contacted you is really theirs (signed out). Read only: nothing is searched for or saved
// beyond the public list, and no WhatsApp or e-mail is opened.
import { startTutorial } from '../lib.mjs';
import { show, checklistHtml } from './shared/mock.mjs';

const t = await startTutorial('general-check-provider', 'guest', { web: true });
const { page } = t;

const nav = page.locator('header a[href="/training-providers"], nav a[href="/training-providers"]').first();
await t.shot('Click Training Provider', nav, { sub: 'In the menu at the top of the Safety Buddy home page.', noScroll: true });
await Promise.all([page.waitForURL(/\/training-providers/), nav.click()]);
await t.settle(1500);

const badge = page.getByText('verified providers').first().locator('xpath=ancestor-or-self::*[contains(@class,"rounded-full")][1]');
await t.shot('Only verified providers are listed', badge, { sub: 'Safety Buddy checks each company and its registration certificate before it appears here.', noTap: true, noScroll: true });

const search = page.getByPlaceholder('Enter provider name, town or postcode');
await search.fill('Dasar Jati');
await t.shot('Search for the provider', search, { sub: 'Type the company name they gave you, or pick your state.', noScroll: true });
await page.getByRole('button', { name: 'Search' }).click();
// the other providers slide out and the list moves up: measure only once it has stopped
await page.waitForFunction(() => document.querySelectorAll('main article, article').length === 1, null, { timeout: 15000 });
await page.waitForTimeout(1200);

const card = page.locator('article').filter({ has: page.locator('h3', { hasText: 'Dasar Jati' }) }).first();
await t.shot('Look for the Verified provider badge', card.getByText('Verified provider'), { sub: 'The name, address and badge must all be there.' });

const open = card.getByRole('button', { name: /View Profile/ });
await t.shot('Click View Profile', open, {});
await open.click();
await page.waitForTimeout(1300); // the profile opens with a height animation
const details = card.locator('div.grid').last();
await t.shot('Compare the contact details', details, { sub: 'The phone, WhatsApp or e-mail that contacted you must match these exactly.', noTap: true });

await search.fill('Kenyalang Safety Academy');
await page.getByRole('button', { name: 'Search' }).click();
await page.waitForFunction(() => document.querySelectorAll('article').length === 0, null, { timeout: 15000 });
await page.waitForTimeout(1200);
const none = page.getByText('No training providers match', { exact: false }).first();
await t.shot('Not on the list? Do not pay', none, { sub: 'A company that is not listed is not registered with Safety Buddy.', noTap: true });

await show(page, checklistHtml());
await t.shot('Before you pay, check', page.locator('#bad'), { sub: 'A different number, a personal account or a request for your password are red flags.', noTap: true, noScroll: true });
await t.shot('Not sure? Ask Safety Buddy', page.locator('#official'), { sub: 'Our only number is 016-886 5619, and our e-mail is hello@sbcmeri.com.', final: true, noTap: true, noScroll: true });
await t.finish();

// Contractor leader: register one staff member (Safety Passport topics, then details).
// node tutorials/contractor-register-staff.mjs            dry run, nothing saved
// node tutorials/contractor-register-staff.mjs --submit   registers "Demo Ali Rahman" for real
import { startTutorial, SUBMIT, readAndTickTopics, testPhone } from '../lib.mjs';

export const NEW_STAFF = 'Demo Ali Rahman';

const t = await startTutorial('contractor-register-staff', 'contractor-leader');
const { page } = t;
const tab = (name) => page.locator('nav.fixed button').filter({ hasText: name }).first();

await t.shot('Tap Staff', tab('Staff'), { sub: 'Your registered workers.', noScroll: true });
await tab('Staff').click();
await t.settle(700);
const reg = page.locator('button.fixed:has-text("Register")');
await t.shot('Tap Register', reg, { sub: 'One worker at a time. For a group, use Many.', noScroll: true });
await reg.click();
await page.waitForTimeout(600);

// step 1: Safety Passport, read and agree to every topic
await readAndTickTopics(page, {
    open: (loc) => t.shot('Open each Safety Passport topic', loc, { sub: 'Read it together with the worker.' }),
    tick: (loc) => t.shot('Tick "I have read and agree"', loc, { sub: 'Do this for all 14 topics.' }),
});
const next = page.locator('button:has-text("Next: staff details")');
await t.shot('Tap Next: staff details', next, { sub: 'All 14 topics are agreed.' });
await next.click();
await page.waitForTimeout(500);

// step 2: details
const name = page.locator('input[placeholder="e.g. Ahmad bin Ali"]');
await t.shot('Type the full name', name, { sub: 'As in the IC or passport.' });
await name.fill(NEW_STAFF);
const phone = page.locator('label:has-text("Phone number")').locator('xpath=following::input[1]');
await t.shot('Type the phone number', phone, { sub: 'Malaysian mobile number. It is also the first password.' });
await phone.pressSequentially(testPhone(), { delay: 10 });
const role = page.locator('input[placeholder^="e.g. Supervisor"]');
await t.shot('Type the role', role, { sub: 'For example General Worker, Welder or Driver.' });
await role.fill('General Worker');
const submit = page.locator('button[type=submit]:has-text("Register staff")');
await t.shot('Tap Register staff', submit, { sub: 'Email and certificate are optional.' });

if (SUBMIT) {
    await submit.click();
    await t.settle(1500);
    const card = page.locator('main').getByText(NEW_STAFF, { exact: true }).first();
    const holder = card.locator('xpath=ancestor::*[self::div or self::li][contains(@class,"rounded")][1]');
    await t.shot('Done! Waiting for approval', holder, {
        sub: 'New staff show as Pending until your client\'s Supervisor and Manager approve them.',
        final: true,
    });
}

await t.finish();

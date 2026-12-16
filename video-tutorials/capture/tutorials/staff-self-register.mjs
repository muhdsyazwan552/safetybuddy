// Contractor worker: register yourself from the staff link your leader shares.
// node tutorials/staff-self-register.mjs            dry run, nothing saved
// node tutorials/staff-self-register.mjs --submit   registers "Demo Siti Aminah" for real
import { startTutorial, SUBMIT, readAndTickTopics, testPhone } from '../lib.mjs';

const ME = 'Demo Siti Aminah';
const t = await startTutorial('staff-self-register', 'contractor-staff');
const { page } = t;

await t.shot('Open the staff link', page.locator('main h2:has-text("Register New Staff")').locator('xpath=ancestor::section[1]'), {
    sub: 'Your leader sends this link. It is the same for everyone in your company.',
    noTap: true,
});
const reg = page.locator('main button:has-text("Register staff")').first();
await t.shot('Tap Register staff', reg);
await reg.click();
await page.waitForTimeout(600);

await readAndTickTopics(page, {
    open: (loc) => t.shot('Open each Safety Passport topic', loc, { sub: 'Read every rule. Ask your leader if something is not clear.' }),
    tick: (loc) => t.shot('Tick "I have read and agree"', loc, { sub: 'Do this for all 14 topics. The tick unlocks after you open the topic.' }),
});
const next = page.locator('button:has-text("Next: staff details")');
await t.shot('Tap Next: staff details', next);
await next.click();
await page.waitForTimeout(500);

const name = page.locator('input[placeholder="e.g. Ahmad bin Ali"]');
await t.shot('Type your full name', name, { sub: 'As in your IC or passport.' });
await name.fill(ME);
const phone = page.locator('label:has-text("Phone number")').locator('xpath=following::input[1]');
await t.shot('Type your phone number', phone, { sub: 'Your own mobile number.' });
await phone.pressSequentially(testPhone(), { delay: 10 });
const role = page.locator('input[placeholder^="e.g. Supervisor"]');
await t.shot('Type your job', role, { sub: 'For example General Worker, Welder or Driver.' });
await role.fill('General Worker');
const submit = page.locator('button[type=submit]:has-text("Register")').last();
await t.shot('Tap Register staff', submit, { sub: 'Email and certificate are optional.' });

if (SUBMIT) {
    await submit.click();
    await t.settle(1800);
    const msg = page.locator('main h2:has-text("Register New Staff")').locator('xpath=ancestor::section[1]');
    await t.shot('Done! Registration sent', msg, {
        sub: 'You are Pending until the Supervisor and Manager approve you. Your leader can see you now.',
        final: true,
        keepToast: true,
    });
}

await t.finish();

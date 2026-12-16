// Contractor leader: upload a certificate (e.g. Working at Height) for a staff member.
// node tutorials/contractor-staff-certificate.mjs            dry run, nothing saved
// node tutorials/contractor-staff-certificate.mjs --submit   uploads it for "Demo Hafiz Nordin"
import { startTutorial, SUBMIT, PHOTO } from '../lib.mjs';

const WHO = 'Demo Hafiz Nordin';
const t = await startTutorial('contractor-staff-certificate', 'contractor-leader');
const { page } = t;
const tab = (name) => page.locator('nav.fixed button').filter({ hasText: name }).first();

await t.shot('Tap Staff', tab('Staff'), { noScroll: true });
await tab('Staff').click();
await t.settle(700);
const person = page.locator(`main button[aria-label="View ${WHO}"]`);
await t.shot('Tap the worker', person, { sub: 'Their details open.' });
await person.dispatchEvent('click'); // the card's see-through button sits under its other controls
await page.waitForTimeout(700);

const form = page.locator('form:has-text("Upload a certification")');
const title = form.locator('input[placeholder^="Certificate name"]');
await t.shot('Type the certificate name', title, { sub: 'For example Working at Height, Welding or CIDB Green Card.' });
await title.fill('Working at Height');
const date = form.locator('input[type=date]').first();
const dateShown = form.locator('input').nth(1);
await t.shot('Set the expiry date', dateShown, { sub: 'Optional. You will see when it is about to expire.' });
await date.fill('2027-12-31').catch(async () => dateShown.fill('31/12/2027'));
await page.waitForTimeout(300);
const choose = form.locator('label:has(input[type=file])');
await t.shot('Choose the file', choose, { sub: 'A PDF or a photo of the certificate, up to 10 MB.' });
await form.locator('input[type=file]').setInputFiles(PHOTO);
await page.waitForTimeout(500);
const upload = form.locator('button[type=submit]');
await t.shot('Tap Upload', upload);

if (SUBMIT) {
    await upload.click();
    await t.settle(1500);
    const item = page.locator('text=Working at Height').first();
    await t.shot('Done! Certificate saved', item.locator('xpath=ancestor::li[1]'), {
        sub: 'Tap it to open the file. Your client can see it too.',
        final: true,
    });
}

await t.finish();

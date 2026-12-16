// Contractor leader: add a machine with its Certificate of Fitness (CF) and operator.
// node tutorials/contractor-add-machinery.mjs            dry run, nothing saved
// node tutorials/contractor-add-machinery.mjs --submit   adds "Excavator EX200" for real
import { startTutorial, SUBMIT, PHOTO } from '../lib.mjs';

const t = await startTutorial('contractor-add-machinery', 'contractor-leader');
const { page } = t;
const tab = (name) => page.locator('nav.fixed button').filter({ hasText: name }).first();
const form = page.locator('form:has(button[type=submit]:has-text("Add machinery"))');
const fieldAfter = (label, what = 'input') => form.locator(`label:has-text("${label}")`).first().locator(`xpath=following::${what}[1]`);

await t.shot('Tap Machinery', tab('Machinery'), { sub: 'Excavators, cranes, lorries and other machines on site.', noScroll: true });
await tab('Machinery').click();
await t.settle(800);
const add = page.locator('main button:has-text("Add Machinery")');
await t.shot('Tap Add Machinery', add);
await add.click();
await page.waitForTimeout(600);

const name = form.locator('input[placeholder^="e.g. Excavator"]');
await t.shot('Type the machine name', name, { sub: 'Name and model, for example Excavator EX200.' });
await name.fill('Excavator EX200');
const plate = fieldAfter('Plate / serial number');
await t.shot('Plate or serial number', plate, { sub: 'Optional, but it helps the inspector find it.' });
await plate.fill('QSA 2041');
const cf = form.locator('label:has(input[type=file])');
await t.shot('Attach the CF', cf, { sub: 'Certificate of Fitness: a PDF or a photo.' });
await form.locator('input[type=file]').setInputFiles(PHOTO);
await page.waitForTimeout(500);
const expiryShown = fieldAfter('CF expiry date');
await t.shot('Set the CF expiry date', expiryShown, { sub: 'You will see a warning 30 days before it expires.' });
const expiryDate = expiryShown.locator('xpath=ancestor::div[1]').locator('input[type=date]');
if (await expiryDate.count()) await expiryDate.fill('2027-06-30');
else await expiryShown.fill('30/06/2027');
await page.waitForTimeout(300);
const operator = fieldAfter('Operator', 'select');
await t.shot('Choose the operator', operator, { sub: 'The worker who drives it.' });
await operator.selectOption({ index: 1 });
const save = form.locator('button[type=submit]');
await t.shot('Tap Add machinery', save);

if (SUBMIT) {
    await save.click();
    await t.settle(1500);
    const item = page.locator('main').getByText('Excavator EX200').first();
    await t.shot('Done! Machine added', item.locator('xpath=ancestor::*[self::li or self::div][contains(@class,"rounded")][1]'), {
        sub: 'Edit it or update the CF when it is renewed. Adding it does not mean it is approved.',
        final: true,
    });
}

await t.finish();

// Inspector: create an inspection (no toolbox talk -> Safety Passport sampling -> one inspection).
// node tutorials/inspector-create-inspection.mjs            dry run, nothing saved
// node tutorials/inspector-create-inspection.mjs --submit   records it for real (creates one visit)
import { startTutorial, SUBMIT, PHOTO } from '../lib.mjs';

const t = await startTutorial('inspector-create-inspection', 'inspector');
const { page } = t;

const plus = page.locator('a[aria-label="New toolbox talk & inspection"]').first();
await t.shot('Tap + to start', plus, { sub: 'From Home, tap the yellow + button.', circle: true, noScroll: true });
await plus.click();
await page.waitForURL('**/visits/create');
await t.settle();

const project = page.locator('main select').first();
await t.shot('Choose your project', project, { sub: 'Pick the project you are visiting.' });
await project.selectOption({ index: 1 });
const projectName = await project.evaluate((s) => s.options[s.selectedIndex].text);
await t.shot('Check the date', page.locator('main input[type=text]').first(), { sub: 'Today is filled in for you.' });
const noBtn = page.locator('button:has-text("No – Proceed")');
await t.shot('Toolbox talk today?', noBtn, { sub: 'No toolbox talk? Tap No to go to Safety Passport sampling.' });
await noBtn.click();
const next = page.locator('button:has-text("Next")').last();
await t.shot('Tap Next', next);
await next.click();
await t.settle();

const worker = page.locator('main button:has-text("Site Foreman"), main ul button').first();
await t.shot('Tick the sampled workers', worker, { sub: 'Tick each worker you checked for their Safety Passport.' });
await worker.click();
const save = page.locator('button:has-text("Save & continue")');
await t.shot('Tap Save & continue', save);
await save.click();
await t.settle();

const cont = page.locator('button:has-text("Continue to inspection")');
await t.shot('Continue to inspection', cont, { sub: 'Now record what you found on site.' });
await cont.click();
await t.settle();

const subcon = page.locator('main select').nth(0);
await t.shot('Choose the contractor', subcon, { sub: 'Who does this finding belong to?' });
await subcon.selectOption({ index: 1 });
const category = page.locator('main select').nth(1);
await t.shot('Choose the category', category);
await category.selectOption({ index: 2 });
await page.waitForTimeout(300);
const subtopic = page.locator('main select').nth(2);
await t.shot('Choose the sub topic', subtopic);
await subtopic.selectOption({ index: 1 });
const good = page.locator('main button:has-text("Good")').first();
await t.shot('Choose the evaluation', good, { sub: 'Good · Poor · Non-Conformance · Client Complaint' });
await good.click();
const location = page.locator('main input[placeholder^="Level 3"]');
await t.shot('Type the location', location, { sub: 'Where exactly on site?' });
await location.fill('Block A, Level 2 - loading bay');
const notes = page.locator('main textarea');
await t.shot('Write what you saw', notes, { sub: 'Notes and photos are required for Poor, NC and CC.' });
await notes.fill('Workers briefed before lifting work. PPE complete, lifting area barricaded.');
await t.shot('Add an evidence photo', page.locator('label:has-text("Add photo")'), { sub: 'Take a photo or choose one from your gallery.' });
await page.locator('main input[type=file]').first().setInputFiles(PHOTO);
await page.waitForTimeout(800);
const submit = page.locator('button:has-text("Submit")').last();
await t.shot('Check, then tap Submit', submit, { sub: 'Use "Add another" first if you have more findings.' });

if (SUBMIT) {
    await submit.click();
    await page.waitForURL((u) => !u.pathname.endsWith('/visits/create'), { timeout: 30000 });
    // after submitting the app opens the Insp list, where the new visit is
    await page.goto(t.url('/inspector/visits'));
    await t.settle(800);
    const card = page.locator('main button').filter({ hasText: /Inspector/ }).filter({ hasText: /pending verification/i }).first();
    await t.shot('Done! Sent for review', card.locator('text=/pending verification/i').first(), {
        sub: 'Find it under Insp. Status: Pending verification until your Supervisor checks it.',
        final: true,
    });
}

await t.finish({ project: projectName });

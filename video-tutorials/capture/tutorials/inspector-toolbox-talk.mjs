// Inspector: record a toolbox talk on its own (Yes -> attendees, topics, photo -> Toolbox talk only).
// node tutorials/inspector-toolbox-talk.mjs            dry run, nothing saved
// node tutorials/inspector-toolbox-talk.mjs --submit   records it for real (creates one toolbox talk)
import { startTutorial, SUBMIT, PHOTO } from '../lib.mjs';

const t = await startTutorial('inspector-toolbox-talk', 'inspector');
const { page } = t;

const plus = page.locator('a[aria-label="New toolbox talk & inspection"]').first();
await t.shot('Tap + to start', plus, { sub: 'From Home, tap the yellow + button.', circle: true, noScroll: true });
await plus.click();
await page.waitForURL('**/visits/create');
await t.settle();

const project = page.locator('main select').first();
await t.shot('Choose your project', project, { sub: 'Pick the project where the talk was held.' });
await project.selectOption({ index: 1 });
const projectName = await project.evaluate((s) => s.options[s.selectedIndex].text);
await t.shot('Check the date', page.locator('main input[type=text]').first(), { sub: 'Today is filled in for you.' });
const yes = page.locator('button:has-text("Yes – Proceed")');
await t.shot('Toolbox talk today? Tap Yes', yes, { sub: 'Yes, a toolbox talk was held.' });
await yes.click();
const next = page.locator('button:has-text("Next")').last();
await t.shot('Tap Next', next);
await next.click();
await t.settle();

const all = page.locator('main button:has-text("Select all")').first();
await t.shot('Tick who attended', all, { sub: 'Tap Select all, or tick each person who was there.' });
await all.click();
await page.waitForTimeout(400);

const topic = page.locator('main p:has-text("Toolbox Topic")').locator('xpath=ancestor::div[contains(@class,"rounded-3xl")][1]').locator('button').first();
await t.shot('Choose the topics', topic, { sub: 'Tick every topic covered in the talk.' });
await topic.click();
await page.waitForTimeout(300);

const photo = page.locator('label:has(input[type=file])').first();
await t.shot('Add a group photo', photo, { sub: 'Optional. You can add the attendance sheet too.' });
await page.locator('main input[type=file]').first().setInputFiles(PHOTO);
await page.waitForTimeout(800);

const save = page.locator('button:has-text("Save & continue")');
await t.shot('Tap Save & continue', save);
await save.click();
await t.settle();

const only = page.locator('button:has-text("Toolbox talk only")');
await t.shot('Tap Toolbox talk only', only, { sub: 'Saves the talk. Choose Continue to inspection if you also inspected.' });

if (SUBMIT) {
    await only.click();
    await page.waitForURL((u) => !u.pathname.endsWith('/visits/create'), { timeout: 90000, waitUntil: 'commit' }).catch(() => {});
    await page.goto(t.url('/inspector/visits'));
    await t.settle(800);
    const card = page.locator('main button').filter({ hasText: /Inspector/ }).filter({ hasText: /pending verification/i }).first();
    const status = card.locator('text=/pending verification/i').first();
    await t.shot('Done! Talk sent for review', status, {
        sub: 'Find it under Insp. It stays Pending verification until your Supervisor checks it.',
        final: true,
    });
}

await t.finish({ project: projectName });

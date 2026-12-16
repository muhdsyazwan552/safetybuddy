// Inspector: report an incident (5-part form, then Submit Report).
// node tutorials/inspector-report-incident.mjs            dry run, nothing saved
// node tutorials/inspector-report-incident.mjs --submit   records it for real (creates one incident)
import { startTutorial, SUBMIT } from '../lib.mjs';

const t = await startTutorial('inspector-report-incident', 'inspector');
const { page } = t;

/** The input / select / textarea that follows a field label. */
const field = (label) => page.locator(`label:text-is("${label}"), label:has-text("${label}")`).first()
    .locator('xpath=following::*[self::input or self::select or self::textarea][1]');

/** Pick the first option matching one of `prefer`, else the first real option. Prints the options. */
async function choose(loc, prefer = []) {
    // some lists load after the field before them is chosen
    await loc.evaluate((s) => new Promise((ok) => {
        const t0 = Date.now();
        const check = () => ([...s.options].some((o) => o.value !== '') || Date.now() - t0 > 6000 ? ok() : setTimeout(check, 150));
        check();
    }));
    const opts = await loc.evaluate((s) => [...s.options].map((o) => ({ v: o.value, t: o.text.trim() })));
    console.log('   options:', opts.map((o) => o.t).join(' | ').slice(0, 300));
    const real = opts.filter((o) => o.v !== '');
    const pick = prefer.map((re) => real.find((o) => re.test(o.t))).find(Boolean) || real[0];
    await loc.selectOption(pick.v);
    await page.waitForTimeout(400);
    return pick.t;
}
const cont = () => page.locator('button:has-text("Continue")').last();

// start from Home
const nav = page.locator('a:has-text("Incidents")').last();
await t.shot('Open Incidents', nav, { sub: 'From Home, tap Incidents at the bottom.', noScroll: true });
await nav.click();
await page.waitForURL('**/inspector/incidents');
await t.settle();
const report = page.locator('a[href$="/inspector/incidents/create"]').first();
await t.shot('Tap Report', report, { sub: 'Start a new incident report.' });
await report.click();
await page.waitForURL('**/incidents/create');
await t.settle();

// 1. basic information
const date = field('Date of Incident');
await t.shot('When did it happen?', date, { sub: 'Set the date and time of the incident.' });
const now = new Date();
const pad = (n) => String(n).padStart(2, '0');
await date.fill(`${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T09:30`);
const project = field('Project / Site Name');
await t.shot('Choose the project', project);
const projectName = await choose(project);
const contractor = field('Contractor / Subcontractor');
await t.shot('Choose the contractor', contractor, { sub: 'If a contractor was involved.' });
await choose(contractor);
const location = field('Location');
await t.shot('Type the location', location, { sub: 'Where on site did it happen?' });
await location.fill('Block A, Level 2 - loading bay');
const person = field('Responsible Person');
if (await person.isDisabled()) {
    // an inspector is filled in as the responsible person automatically
    await t.shot('Responsible person is you', person, { sub: 'Filled in for you as the reporting inspector.', noTap: true });
} else {
    await t.shot('Choose the responsible person', person);
    await choose(person);
}
await t.shot('Tap Continue', cont(), { sub: 'Part 1 of 5 done.' });
await cont().click();
await page.waitForTimeout(500);

// 2. incident type
const type = field('Incident Type');
await t.shot('Choose the incident type', type, { sub: 'Add the injury and body part if someone was hurt.' });
await choose(type, [/near miss/i, /first aid/i]);
await t.shot('Tap Continue', cont());
await cont().click();
await page.waitForTimeout(500);

// 3. case details
const desc = field('Incident Description');
await t.shot('Describe what happened', desc, { sub: 'Short and factual: what, who, how.' });
await desc.fill('A pallet slipped from the trolley at the loading bay. Nobody was hurt; the area was cleared.');
const cause = field('Immediate Cause');
await t.shot('Choose the immediate cause', cause);
await choose(cause, [/unsafe condition/i]);
await t.shot('Tap Continue', cont());
await cont().click();
await page.waitForTimeout(500);

// 4. actions
const action = field('Immediate Action Taken');
await t.shot('What did you do straight away?', action, { sub: 'Choose the immediate action taken.' });
await choose(action, [/area isolated/i]);
await t.shot('Tap Continue', cont());
await cont().click();
await page.waitForTimeout(500);

// 5. review + submit
const submit = page.locator('button:has-text("Submit")').last();
await t.shot('Check, then Submit Report', submit, { sub: 'Tap Edit on any part to change it.' });

if (SUBMIT) {
    await submit.click();
    // saving to a remote database can take a while
    await page.waitForURL((u) => !u.pathname.endsWith('/create'), { timeout: 90000, waitUntil: 'commit' }).catch(() => {});
    await t.settle(1000);
    if (!page.url().endsWith('/inspector/incidents')) {
        await page.goto(t.url('/inspector/incidents'));
        await t.settle(800);
    }
    const first = page.locator('main button').filter({ hasText: /SBT\/INC|INC\// }).first();
    await t.shot('Done! Incident reported', first, {
        sub: 'It is now Open. Your Supervisor reviews and closes it.',
        final: true,
    });
}

await t.finish({ project: projectName });

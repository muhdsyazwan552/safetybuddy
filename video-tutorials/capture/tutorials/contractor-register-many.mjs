// Contractor leader: register a group of workers at once after briefing them (paste a list).
// Needs the passport_method migration on the database the site uses.
// node tutorials/contractor-register-many.mjs            dry run, nothing saved
// node tutorials/contractor-register-many.mjs --submit   registers 3 "Demo" workers for real
import { startTutorial, SUBMIT, readAndTickTopics, testPhone } from '../lib.mjs';

const fmt = (p) => `${p.slice(0, 3)}-${p.slice(3, 6)} ${p.slice(6)}`;
const LIST = [
    `Demo Rahim Bakar, ${fmt(testPhone())}, General Worker`,
    `Demo Kumar Selvam, ${fmt(testPhone())}, Welder`,
    `Demo Jenny Lau, ${fmt(testPhone())}, Safety Marshal`,
].join('\n');

const t = await startTutorial('contractor-register-many', 'contractor-leader');
const { page } = t;
const tab = (name) => page.locator('nav.fixed button').filter({ hasText: name }).first();
const modal = page.locator('.fixed').filter({ hasText: 'Register many' }).last();

await t.shot('Tap Staff', tab('Staff'), { sub: 'For a whole team at once.', noScroll: true });
await tab('Staff').click();
await t.settle(700);
const many = page.locator('main button:has-text("Many")');
await t.shot('Tap Many', many, { sub: 'Brief the whole group on the Safety Passport first.' });
await many.click();
await page.waitForTimeout(700);

// step 1: the leader confirms the briefing for every topic
await readAndTickTopics(page, {
    open: (loc) => t.shot('Open each topic you briefed', loc, { sub: 'You confirm the whole group was briefed on it.' }),
    tick: (loc) => t.shot('Tick it', loc, { sub: 'Do this for all 14 topics.' }),
});
const next = page.locator('.fixed button:has-text("Next: worker list")').last();
await t.shot('Tap Next', next, { sub: 'Now add the workers.' });
await next.click();
await page.waitForTimeout(600);

// step 2: paste the list
const paste = page.locator('.fixed button:has-text("Paste list")').last();
await t.shot('Tap Paste list', paste, { sub: 'Or tap Add person and type each one.' });
await paste.click();
await page.waitForTimeout(400);
const area = page.locator('.fixed textarea').last();
await t.shot('Paste one worker per line', area, { sub: 'Name, Phone, Role. Copy it from WhatsApp, Excel or Notes.' });
await area.fill(LIST);
const add = page.locator('.fixed button:has-text("Add to list")').last();
await t.shot('Tap Add to list', add, { sub: 'Check each row. Fix anything marked in red.' });
await add.click();
await page.waitForTimeout(600);
const submit = page.locator('.fixed button[type=submit]').last();
await t.shot('Tap Register', submit, { sub: 'Up to 50 workers at a time.' });

if (SUBMIT) {
    await submit.click();
    await t.settle(2000);
    const first = page.locator('main').getByText('Demo Rahim Bakar', { exact: true }).first();
    await t.shot('Done! All registered', first.locator('xpath=ancestor::*[self::div or self::li][.//button[normalize-space()="Edit"]][1]'), {
        sub: 'Each one is Pending until the Supervisor and Manager approve.',
        final: true,
    });
}

await t.finish();

// Supervisor: review a new incident and send it to the Manager. node tutorials/supervisor-review-incident.mjs [--submit]
import { startTutorial, SUBMIT } from '../lib.mjs';
import { navTab } from './shared/review.mjs';

const t = await startTutorial('supervisor-review-incident', 'supervisor');
const { page } = t;

const tab = navTab(page, 'Incidents');
await t.shot('Tap Incidents', tab, { noScroll: true });
await tab.click();
await t.settle(700);
const filter = page.locator('main button').filter({ hasText: /^Submitted/ }).first();
await t.shot('Tap Submitted', filter, { sub: 'New incidents waiting for your review.' });
const card = page.locator('main button').filter({ hasText: 'SBT/INC/' }).filter({ hasText: 'SBT/INC/005' }).first();
for (let i = 0; i < 3 && !(await page.locator('main button').filter({ hasText: 'SBT/INC/' }).first().textContent()).includes('SUBMITTED'); i++) {
    await filter.click(); // the list sometimes needs a second tap while it is still loading
    await t.settle(900);
}
await t.shot('Tap the incident', card);
await card.click();
await page.waitForTimeout(1000); // let the card finish opening
const details = page.locator('main a').filter({ hasText: /view full details/i }).first();
await details.waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
if (await details.count()) {
    await t.shot('Tap View full details', details);
    await Promise.all([page.waitForURL(/\/review\/incidents\/\d+/, { timeout: 30000, waitUntil: 'commit' }), details.click()]);
    console.log('opened', page.url());
}
await t.settle(800);
const reply = page.locator('main textarea').first();
await t.shot('Write your reply', reply, { sub: 'Read the report first. Say what was done and what happens next.' });
await reply.fill('Checked with the team. Trolley loads must be strapped. Briefed at the morning toolbox talk.');
const close = page.locator('main button').filter({ hasText: 'Verify and send reply' }).first();
await t.shot('Tap Verify and send reply', close, { sub: 'It goes to the Manager to approve and close.' });

if (SUBMIT) {
    await close.click();
    await t.settle(1500);
    const done = page.locator('section[aria-label="Review progress"]').first();
    await t.shot('Done! Sent to the Manager', done, { sub: 'It shows as Reviewed until the Manager approves it.', final: true, keepToast: true });
}
await t.finish();

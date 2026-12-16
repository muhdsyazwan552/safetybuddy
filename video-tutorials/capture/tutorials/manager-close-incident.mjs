// Manager: approve and close an incident the Supervisor has reviewed. node tutorials/manager-close-incident.mjs [--submit]
import { startTutorial, SUBMIT } from '../lib.mjs';
import { navTab } from './shared/review.mjs';

const t = await startTutorial('manager-close-incident', 'manager');
const { page } = t;

const tab = navTab(page, 'Incidents');
await t.shot('Tap Incidents', tab, { noScroll: true });
await tab.click();
await t.settle(700);
const filter = page.locator('main button').filter({ hasText: /^Reviewed/ }).first();
await t.shot('Tap Reviewed', filter, { sub: 'Incidents the Supervisor has checked.' });
const card = page.locator('main button').filter({ hasText: 'SBT/INC/' }).filter({ hasText: 'REVIEWED' }).first();
for (let i = 0; i < 3 && !(await page.locator('main button').filter({ hasText: 'SBT/INC/' }).first().textContent()).includes('REVIEWED'); i++) {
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
await reply.fill('Spill cleaned up and the drain cover replaced. Toolbox talk on spill kits held on site.');
const close = page.locator('main button').filter({ hasText: 'Approve and close incident' }).first();
await t.shot('Tap Approve and close incident', close);

if (SUBMIT) {
    await close.click();
    await t.settle(1500);
    const done = page.locator('main').getByText(/closed|approved/i).first();
    await t.shot('Done! Incident closed', done, { sub: 'Need more work later? Open it again and tap Reopen.', final: true, keepToast: true });
}
await t.finish();

// Company Admin: Compliance & Penalty settings. Saves the same values again. node tutorials/admin-penalty.mjs
import { startTutorial, SUBMIT } from '../lib.mjs';
import { blurPrivate, menuTo } from './shared/admin.mjs';

const t = await startTutorial('admin-penalty', 'admin', { web: true });
const { page } = t;
blurPrivate(t);
await menuTo(t, 'Compliance & Penalty', '/compliance-metrics');
const toggles = page.locator('label').filter({ hasText: 'Scoring' }).first().locator('xpath=ancestor::*[.//label[contains(., "Penalties")]][1]');
await t.shot('Turn parts on or off', toggles, { sub: 'Scoring, BSPR ranking and Penalties.', noTap: true });
const pct = page.locator('input[type=number]').first();
await t.shot('Targets and penalties', pct, { sub: 'Below the target %, the contractor is charged the RM amount.' });
const gold = page.locator('xpath=//label[contains(., "GOLD")]/following::input[1]').first();
await t.shot('Gold, Silver and Bronze', gold, { sub: 'The SPGPNC score needed for each rank.' });
const save = page.locator('button').filter({ hasText: 'Save settings' }).first();
await t.shot('Click Save settings', save);
if (SUBMIT) {
    await save.click();
    await t.settle(1500);
    await t.shot('Done! Saved', save, { sub: 'New daily reports use these settings.', final: true, keepToast: true, noTap: true });
}
await t.finish();

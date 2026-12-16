// Company Admin: the Safety Passport rules. Opens a topic and cancels: nothing is saved. node tutorials/admin-safety-passport.mjs
import { startTutorial } from '../lib.mjs';
import { blurPrivate, menuTo } from './shared/admin.mjs';

const t = await startTutorial('admin-safety-passport', 'admin', { web: true });
const { page } = t;
blurPrivate(t);
await menuTo(t, 'Safety Passport', '/safety-passport');
const first = page.locator('main button').filter({ hasText: 'Safety Passport Rules Briefing' }).first();
await t.shot('Your rules, in order', first, { sub: 'Contractors and workers must agree to every topic. Topic 1 is locked.', noTap: true });
const topic = page.locator('main button').filter({ hasText: /^\s*2\s*Introduction/ }).first();
const card = topic.locator('xpath=..');
const pencil = card.locator('button').last();
await t.shot('Click the pencil', pencil, { sub: 'Change the words of a topic.' });
await pencil.click();
await page.waitForTimeout(900);
const save = page.locator('button:visible').filter({ hasText: /^\s*(Save changes|Save|Update)\s*$/ }).last();
const text = page.locator('textarea:visible').first();
await t.shot('Edit the rule', text, { sub: 'Keep it short and clear.' });
await t.shot('Click Save changes', save, { sub: 'Contractors read the new words from now on. Cancel keeps the old ones.' });
// never saved here: saving rewrites the topic and re-checks every contractor's Safety Passport
await page.locator('button:visible').filter({ hasText: /^\s*Cancel\s*$/ }).last().click();
await page.waitForTimeout(700);
const add = page.locator('main button').filter({ hasText: 'Add topic' }).first();
await t.shot('Need a new rule?', add, { sub: 'Click Add topic. Contractor preview shows what they will read.', final: true, keepToast: true });
await t.finish();

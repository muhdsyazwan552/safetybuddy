// Supervisor: the review portal after signing in. Read only.
import { startTutorial } from '../lib.mjs';
import { navTab } from './shared/review.mjs';

const t = await startTutorial('supervisor-portal-tour', 'supervisor');
const { page } = t;
const section = (title) => page.locator('main h2').filter({ hasText: title }).first().locator('xpath=ancestor::section[1]');

await t.shot('Your Home page', section('Needs your verification'), { sub: 'Everything waiting for you to check, with how many. Tap a line to open it.', noTap: true });
await t.shot('This month at a glance', section('Performance'), { sub: 'Scores for your projects. Open reports for the details.', noTap: true });
for (const [name, sub] of [
    ['Insp', 'Toolbox talks and inspections to verify before the Manager approves.'],
    ['NC / CC', 'Cases raised on site, and the contractors\' replies.'],
    ['Incidents', 'Accidents and incidents for you to review first.'],
]) {
    const tab = navTab(page, name);
    await t.shot(`Tap ${name}`, tab, { sub, noScroll: true });
    await tab.click();
    await t.settle(700);
}
const more = navTab(page, 'More');
await t.shot('Tap More', more, { sub: 'Projects, Reports, Subcontractors and Staff approval.', noScroll: true });
await more.click();
await page.waitForTimeout(700);
const menu = page.locator('a').filter({ hasText: 'Staff approval' }).last().locator('xpath=ancestor::*[.//a[contains(., "Reports")]][1]');
await t.shot('Everything else is here', menu, { sub: 'The red numbers show what is waiting for you.', final: true });
await t.finish();

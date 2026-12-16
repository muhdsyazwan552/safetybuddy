// Supervisor: contractor performance - SPGPNC & BSPR reports and the Subcontractors page. Read only.
import { startTutorial } from '../lib.mjs';
import { openMore } from './shared/review.mjs';

const t = await startTutorial('supervisor-reports', 'supervisor');
const { page } = t;

const reports = await openMore(t, 'Reports', { sub: 'Reports and Subcontractors are in More.' });
await t.shot('Tap Reports', reports);
await reports.click();
await t.settle(900);
const first = page.locator('main a[href^="/review/reports/daily/"]').first();
await t.shot('Daily reports', first, { sub: 'One report per contractor per inspection day, with its score. Tap one to open it.' });
await first.click();
await t.settle(900);
await t.shot('The report', page.locator('main h1').first(), { sub: 'Score, findings and any penalty are worked out for you.', noTap: true });
await page.goBack({ waitUntil: 'commit' });
await t.settle(800);
const monthly = page.locator('main a[href="/review/reports?tab=monthly"]').first();
await t.shot('Tap Monthly reports', monthly, { sub: 'The whole month for each contractor, with its BSPR rank.' });
await monthly.click();
await t.settle(900);
const subs = await openMore(t, 'Subcontractors', { sub: 'To see one contractor\'s full record.' });
await t.shot('Tap Subcontractors', subs);
await subs.click();
await t.settle(900);
const company = page.locator('main a[href^="/review/subcons/"]').first();
await t.shot('Each contractor at a glance', company, { sub: 'Staff, who is on site today, open NC / CC and machines. Tap to see more.', final: true, noTap: true });
await t.finish();

// Company Admin: Non-Conformance and Client Complaint cases. Read only (Reopen is not clicked).
import { startTutorial } from '../lib.mjs';
import { blurPrivate, menuTo } from './shared/admin.mjs';

const t = await startTutorial('admin-nc-cc', 'admin', { web: true });
const { page } = t;
blurPrivate(t);
await menuTo(t, 'Non-Conformance', '/non-conformance', { sub: 'Under NC & CC, on the left.' });
await t.shot('Filter by status', page.locator('main select').nth(1), { sub: 'Awaiting reply, Replied, Returned or Closed.' });
await t.shot('One row per case', page.locator('main tbody tr').first(), { sub: 'Code, project, contractor, date and status.', noTap: true });
const view = page.locator('main a[href^="/case/nc/"]').first();
await t.shot('Click the eye', view, { sub: 'Open the case.' });
await Promise.all([page.waitForURL(/\/case\/nc\//, { timeout: 30000, waitUntil: 'commit' }), view.click()]);
await t.settle(1500);
const sec = (title) => page.locator('main h2').filter({ hasText: title }).first().locator('xpath=ancestor::section[1] | ancestor::div[contains(@class,"rounded")][1]').last();
await t.shot('What was found', sec('CASE INFORMATION'), { sub: 'The finding, the project and the photos.', noTap: true });
await t.shot("The contractor's reply", sec('ACTION FROM SUBCONTRACTOR'), { sub: 'What they did, with photos.', noTap: true });
await t.shot('Reopen if needed', page.locator('main button').filter({ hasText: 'Reopen case' }).first(), { sub: 'Add a comment, then Reopen case. The contractor replies again.', noTap: true });
await page.evaluate(() => { window.scrollTo(0, 0); document.querySelector('main')?.scrollTo(0, 0); }); // the admin pages scroll inside <main>
const cc = page.locator('a[href$="/client-complaint"]:visible').first();
await t.shot('Client Complaint works the same', cc, { sub: 'Complaints from your client, in the same steps.', final: true, noScroll: true, noTap: true });
await t.finish();

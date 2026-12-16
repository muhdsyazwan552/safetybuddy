// Contractor leader: open the staff report and the Safety Passport PDF (read only, saves nothing).
// node tutorials/contractor-reports.mjs [--submit]   (--submit only saves the frames for the video)
import { startTutorial } from '../lib.mjs';

const t = await startTutorial('contractor-reports', 'contractor-leader');
const { page } = t;
const tab = (name) => page.locator('nav.fixed button').filter({ hasText: name }).first();

await t.shot('Tap Staff', tab('Staff'), { sub: 'Reports are made from your staff list.', noScroll: true });
await tab('Staff').click();
await t.settle(800);
const report = page.locator('main select[aria-label="Generate Report"]');
await t.shot('Tap Generate Report', report, { sub: 'Choose All staff, or Active staff only.' });
const [popup] = await Promise.all([page.context().waitForEvent('page'), report.selectOption('all')]);
await popup.waitForLoadState('networkidle').catch(() => {});
await popup.waitForSelector('#list canvas', { timeout: 60000 }).catch(() => {});
await popup.waitForTimeout(1500);
// landscape pages are tiny on a phone: zoom in twice so the names can be read
for (let i = 0; i < 2; i++) {
    await popup.locator('#zoom-in').click();
    await popup.waitForTimeout(900);
}

await t.shot('Your report opens', popup.locator('#pages'), { sub: 'Every worker with their status and Safety Passport. Zoom with + and −, scroll sideways.', noTap: true, on: popup, noScroll: true });
await t.shot('Tap Save PDF', popup.locator('a.btn:has-text("Save PDF")'), { sub: 'Save it, print it or send it to your client.', on: popup, noScroll: true });
await popup.close();

await page.bringToFront();
await t.shot('For the Safety Passport, tap Passport', tab('Passport'), { noScroll: true });
await tab('Passport').click();
await t.settle(700);
const pdf = page.locator('main a:has-text("Download Safety Passport")');
await t.shot('Tap Download Safety Passport', pdf, { sub: 'The PDF lists every rule your team was briefed on, signed off by you.' });

await t.finish();

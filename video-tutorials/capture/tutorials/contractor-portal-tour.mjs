// Contractor leader: what is on the company page (read only, saves nothing).
// node tutorials/contractor-portal-tour.mjs [--submit]   (--submit only saves the frames for the video)
import { startTutorial } from '../lib.mjs';

const t = await startTutorial('contractor-portal-tour', 'contractor-leader');
const { page } = t;
const tab = (name) => page.locator('nav.fixed button').filter({ hasText: name }).first();

await t.shot('Open the leader link', page.locator('main section').first(), {
    sub: 'Your client sends you this private link. Keep it to yourself: it is your company page.',
    noTap: true,
});
await t.shot('Your daily safety rank', page.locator('main h3:has-text("BSPR Status")').locator('xpath=ancestor::section[1]'), {
    sub: 'BSPR shows how your company did. Tap the arrows to see other days.',
    noTap: true,
});

const pages = [
    ['Attendance', 'Attendance', 'Tick who worked today. Hours are counted for you.'],
    ['Cases', 'Cases', 'Findings from inspectors. Reply with what you fixed.'],
    ['Staff', 'Staff', 'Register, edit and check your workers.'],
    ['Passport', 'Safety Passport', 'The rules your team was briefed on, and the PDF.'],
    ['Machinery', 'Machinery', 'Machines on site with their certificate.'],
];
for (const [name, title, sub] of pages) {
    const b = tab(name);
    await b.click();
    await t.settle(900);
    // bring the part that just opened to the top, under the header
    await page.evaluate(() => {
        const hs = [...document.querySelectorAll('main h2')];
        const h = hs[hs.length - 1];
        if (h) window.scrollTo({ top: h.getBoundingClientRect().top + window.scrollY - 90 });
    });
    await page.waitForTimeout(300);
    await t.shot(title, b, { sub, noScroll: true });
}

await t.finish();

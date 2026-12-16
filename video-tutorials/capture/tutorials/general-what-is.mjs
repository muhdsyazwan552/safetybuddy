// General: the public home page, on a computer. Read only. node tutorials/general-what-is.mjs
import { startTutorial } from '../lib.mjs';

const t = await startTutorial('general-what-is', 'guest', { web: true });
const { page } = t;
const heading = (text) => page.locator('h1, h2').filter({ hasText: text }).first();

await t.shot('What is Safety Buddy?', heading('What is Safety Buddy'), { sub: 'Safety control, performance and reporting for companies and their contractors.', noTap: true });
await t.shot('One system, every module', heading('Integrated modules'), { sub: 'Site visits, toolbox talks, inspections, NC / CC, incidents, manhours and reports.', noTap: true });
await t.shot('A role for everyone', heading('Roles and responsibilities'), { sub: 'Company Admin, Inspector, Supervisor, Manager, and contractors by link.', noTap: true });
await t.shot('Clear pricing', heading('Clear pricing'), { sub: 'Choose a package when you are ready. Start with a free trial.', noTap: true });
await t.shot('Questions?', page.locator('a[href="/faq"]').filter({ hasText: 'FAQ & user guide' }).first(), { sub: 'The FAQ has answers and videos for every role.' });
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(400);
await t.shot('Click Get started', page.locator('header a[href="/register-view"], nav a[href="/register-view"]').filter({ hasText: 'Get started' }).first(), { sub: 'Register your company in a minute.', final: true, noScroll: true });
await t.finish();

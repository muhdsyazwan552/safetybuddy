// __TITLE__ (__LABEL__): __SUMMARY__
// What it changes: nothing. It only opens pages; the one saving click runs with --submit only.
// (Say here exactly what a --submit run saves, or that it is read only.)
//
// Made from tutorials/_template.mjs by `node new-video.mjs`. The house style, in short:
//  - one t.shot() per step; 8 to 14 steps, so the video stays under ~35 s
//  - caption: what to do, imperative, at most ~6 words ("Click Buy Now"); a view step names what is
//    shown ("Your order number") and has noTap
//  - sub: one short sentence that explains why or what happens next
//  - demo data only; never click Delete / Reopen / Approve / Buy unless the video is about it
//  - personal e-mails, phone numbers and contractor links are blurred (blurPrivate)
//  - the last step has { final: true } and shows the result
import { startTutorial, SUBMIT } from '../lib.mjs';
import { menuTo, blurPrivate } from './shared/admin.mjs';
// Also available when needed:
// import { navTab, openMore } from './shared/review.mjs';            // Manager / Supervisor phone menus
// import { show, chatHtml, receiptHtml, checklistHtml } from './shared/mock.mjs'; // drawn pages (WhatsApp, receipt, checklist)
// import { dialogConfirm, testPhone } from '../lib.mjs';              // SweetAlert confirm button, a fresh test phone
// A video that must create a company: see general-pay-whatsapp.mjs and tools/test-company.php.

// role: admin | inspector | manager | supervisor | contractor-leader | contractor-staff | guest (signed out)
// web: true = computer (1920x1080 video), false = phone (1080x1920 video). start: first page for 'guest'.
const t = await startTutorial('__SLUG__', '__ROLE__', { web: __WEB__, start: '/' });
const { page } = t;
blurPrivate(t); // { wide: true } blurs every e-mail and phone number on the page (e.g. a staff list)

// Admin pages scroll inside <main>, not the window: use this before a shot near the top of a page.
const top = () => page.evaluate(() => { window.scrollTo(0, 0); document.querySelector('main')?.scrollTo(0, 0); });

// 1. Open the page from the menu (web: sidebar link; phone: opens the menu first).
// await menuTo(t, 'Employee', '/employee', { sub: 'Under Project Setting in the menu on the left.' });

// 2. Point at a control, then use it.
// const add = page.getByRole('button', { name: 'Add employee' });
// await t.shot('Click Add employee', add, { sub: 'Top right of the list.' });
// await add.click();
// await t.settle(800);

// 3. Show something without a tap (a card, a table, a status).
// const card = page.getByText('Total staff').locator('xpath=ancestor::*[self::section or self::div][contains(@class,"rounded")][1]');
// await t.shot('Your staff at a glance', card, { sub: 'Updated as you add people.', noTap: true });

// 4. The one action that saves: only with --submit, so dry runs change nothing.
// const save = page.getByRole('button', { name: 'Save' });
// await t.shot('Click Save', save, {});
// if (SUBMIT) { await save.click(); await t.settle(1500); }

// 5. The result.
// await t.shot('Saved', page.getByText('Employee added').first(), { sub: 'It appears in the list.', final: true, noTap: true });

await t.shot('__TITLE__', null, { sub: 'Replace this placeholder step with the real steps above.', final: true, noTap: true });
await t.finish();

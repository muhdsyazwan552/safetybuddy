// Shared helpers for recording a tutorial: sign in as a role, then save one phone screenshot per step
// together with the on-screen box of the control to tap. The Remotion project turns these into a video.
import { launchBrowser } from './browser.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const VIEW = { width: 390, height: 844 };
/** Desktop browser size for `{ web: true }` tutorials (Company Admin). */
export const WEB_VIEW = { width: 1440, height: 900 };
export const SUBMIT = process.argv.includes('--submit'); // without it, the last (saving) action is skipped
export const DRY = !SUBMIT;
export const creds = JSON.parse(fs.readFileSync(path.join(here, 'creds.json'), 'utf8'));
export const PHOTO = path.resolve(here, '../../public/images/landing/guide-2.jpg');

/**
 * Start a recording. Frames go to remotion/public/frames/<slug>/ (or capture/dry/<slug>/ on a dry run),
 * the step list to remotion/src/tutorials/<slug>.json.
 */
/** `web: true` records a desktop browser instead of a phone, for a landscape video. Role 'guest' stays signed out and opens `start`. */
export async function startTutorial(slug, role, { web = false, start = '/' } = {}) {
    const view = web ? WEB_VIEW : VIEW;
    const scale = web ? 1.5 : 3;
    const format = web ? 'web' : 'phone';
    const frameDir = DRY ? path.join(here, 'dry', slug) : path.resolve(here, '../remotion/public/frames', slug);
    fs.rmSync(frameDir, { recursive: true, force: true });
    fs.mkdirSync(frameDir, { recursive: true });

    const browser = await launchBrowser();
    const ctx = await browser.newContext(web ? { viewport: view, deviceScaleFactor: scale } : { viewport: view, deviceScaleFactor: scale, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    const steps = [];

    if (role === 'guest') {
        // signed out: the public pages, the sign-in page...
        await page.goto(`${creds.baseUrl}${start}`, { waitUntil: 'networkidle' });
    } else if (role === 'contractor-leader' || role === 'contractor-staff') {
        // contractors have no password: they open the secret link their client shares
        const link = creds.contractor?.[role === 'contractor-leader' ? 'leader' : 'staff'];
        if (!link) throw new Error('No contractor links in creds.json');
        await page.goto(`${creds.baseUrl}${link}`);
    } else {
        const account = creds.accounts[role];
        if (!account) throw new Error(`No account for role "${role}" in creds.json`);
        await page.goto(`${creds.baseUrl}/login`);
        await page.fill('#email', account.email);
        await page.fill('#password', account.password);
        await Promise.all([page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 30000 }), page.click('button[type=submit]')]);
    }
    await settle(page, 800);

    const t = {
        page,
        steps,
        url: (p) => `${creds.baseUrl}${p}`,
        settle: (ms) => settle(page, ms),
        /** Screenshot with `loc` centred and boxed. Options: sub, circle, final, noScroll, noTap, keepToast, on (another tab). */
        async shot(caption, loc, extra = {}) {
            const pg = extra.on || page;
            let box = null;
            if (loc) {
                if (!extra.noScroll) {
                    await loc.evaluate((el) => el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }));
                    await pg.waitForTimeout(350);
                }
                const b = await loc.boundingBox();
                box = b && { x: b.x, y: b.y, w: b.width, h: b.height };
            }
            // pop-up toasts ("Saved", "Info"...) would cover the screen; dialogs stay
            // (hidden with CSS only for the screenshot: removing them breaks the app's next dialog)
            const hide = extra.keepToast ? null : await pg.addStyleTag({ content: '.swal2-container:has(.swal2-toast){visibility:hidden!important}' });
            if (this.beforeShot) await this.beforeShot(pg); // e.g. blur private details
            const file = `${String(steps.length + 1).padStart(2, '0')}.png`;
            await pg.screenshot({ path: path.join(frameDir, file) });
            if (hide) await hide.evaluate((el) => el.remove());
            const { noScroll, keepToast, on, ...rest } = extra;
            steps.push({ image: file, caption, box, ...rest });
            // kept up to date, so a run that fails near the end still has its steps (see addFinal.mjs)
            fs.writeFileSync(path.join(frameDir, 'steps.json'), JSON.stringify({ format, viewport: view, scale, slug, steps }, null, 2));
            console.log(file, caption, box ? `${Math.round(box.x)},${Math.round(box.y)} ${Math.round(box.w)}x${Math.round(box.h)}` : '');
        },
        async finish(meta = {}) {
            const json = JSON.stringify({ format, viewport: view, scale, slug, ...meta, steps }, null, 2);
            fs.writeFileSync(path.join(frameDir, 'steps.json'), json);
            if (!DRY) fs.writeFileSync(path.resolve(here, '../remotion/src/tutorials', `${slug}.json`), json);
            await browser.close();
            console.log(DRY ? `dry run: ${frameDir}` : `saved ${steps.length} steps for ${slug}`);
        },
    };
    return t;
}

/** The confirm button of the app's pop-up dialog (SweetAlert). */
export const dialogConfirm = (page) => page.locator('.swal2-popup .swal2-confirm');

/** A Malaysian mobile number nobody uses yet, e.g. 0137 123 456 -> digits only. */
export const testPhone = () => '013' + String(Math.floor(1000000 + Math.random() * 8999999));

/**
 * Safety Passport checklist in the register form: open each topic, then tick "I have read".
 * `shot` (optional) is called with the first topic's opener and checkbox so the video can show one.
 */
export async function readAndTickTopics(page, shot) {
    const items = page.locator('[role=dialog] ul > li, .fixed ul > li').filter({ has: page.locator('input[type=checkbox]') });
    const n = await items.count();
    for (let i = 0; i < n; i++) {
        const li = items.nth(i);
        const opener = li.locator('button').first();
        const box = li.locator('input[type=checkbox]');
        if (i === 0 && shot) await shot.open(opener);
        await opener.click();
        await page.waitForTimeout(120);
        if (i === 0 && shot) await shot.tick(box);
        if (!(await box.isChecked())) await box.check();
        await opener.click(); // close it again to keep the list short
    }
    return n;
}

async function settle(page, ms = 500) {
    await page.waitForLoadState('networkidle').catch(() => {});
    // the app shows a "Processing..." pop-up while it saves; wait for it to go
    await page.waitForFunction(() => !document.querySelector('.swal2-popup.swal2-loading, [role=status][aria-busy=true]'), null, { timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(ms);
}

// Helpers for the Company Admin pages: the side menu, and blurring private details in the videos.

/**
 * Blur, in every screenshot, details that must not be public: the demo accounts' e-mails and
 * phone numbers (a new account's first password is its phone number) and the contractors' secret links.
 */
export function blurPrivate(t, { wide = false } = {}) {
    // wide: every e-mail address and phone number on the page, e.g. a contractor's workers
    const apply = (pg) => pg.evaluate((wide) => {
            const re = wide
                ? /[\w.+-]+@[\w-]+\.[\w.]+|\b0\d{1,2}[- ]?\d{3,4}[- ]?\d{3,4}\b|\+60[\d -]{8,}|\/subcon\/[A-Za-z0-9]{10,}/
                : /[\w.+-]+@(example\.test|test\.com)\b|\b01\d[- ]?555[- ]?\d{4}\b|\/subcon\/[A-Za-z0-9]{10,}/;
            const bad = (s) => re.test(s || '');
            document.querySelectorAll('input, textarea').forEach((el) => { if (bad(el.value) || bad(el.placeholder)) el.style.filter = 'blur(6px)'; });
            const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
            for (let n = walk.nextNode(); n; n = walk.nextNode()) {
                if (bad(n.nodeValue) && n.parentElement) n.parentElement.style.filter = 'blur(6px)';
            }
        }, wide);
    // twice: a page that is still drawing can replace the elements blurred the first time
    t.beforeShot = async (pg) => { await apply(pg); await pg.waitForTimeout(300); await apply(pg); };
}

/**
 * Go to a page through the side menu. On a phone the menu opens first (filmed); on a computer
 * the menu is always on the left, so only the link is filmed.
 */
export async function menuTo(t, label, href, { sub, film = true } = {}) {
    const { page } = t;
    const open = page.getByRole('button', { name: 'Open menu' });
    const phone = await open.isVisible().catch(() => false);
    if (phone) {
        if (film) await t.shot('Open the menu', open, { sub: sub || 'Tap the three lines at the top left.', noScroll: true });
        await open.click();
        await page.waitForTimeout(600);
    }
    const link = page.locator(`a[href$="${href}"]:visible`).filter({ hasText: label }).first();
    await t.shot(phone ? `Tap ${label}` : `Click ${label}`, link, phone ? {} : { sub: sub || 'In the menu on the left.' });
    await Promise.all([page.waitForURL((u) => u.pathname === href, { timeout: 30000, waitUntil: 'commit' }), link.click()]);
    await t.settle(1000);
}

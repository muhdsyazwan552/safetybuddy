// Helpers for the review portal (Manager / Supervisor): bottom tabs and the More menu.
const TAB = { Home: '/review/dashboard', Insp: '/review/visits', 'NC / CC': '/review/cases', Incidents: '/review/incidents' };

/** A bottom tab: Home, Insp, NC / CC, Incidents or More. */
export function navTab(page, name) {
    if (name === 'More') return page.locator('button').filter({ hasText: /^\s*\d*\s*More\s*$/ }).last();
    return page.locator(`a[href="${TAB[name]}"]`).filter({ hasText: name }).last();
}

/** Open the More menu and return one of its links (Projects, Reports, Subcontractors, Staff approval). */
export async function openMore(t, item, { film = true, sub } = {}) {
    const { page } = t;
    const more = navTab(page, 'More');
    if (film) await t.shot('Tap More', more, { sub: sub || 'The rest of the menu is here.', noScroll: true });
    await more.click();
    await page.waitForTimeout(500);
    return page.locator('a').filter({ hasText: item }).last();
}

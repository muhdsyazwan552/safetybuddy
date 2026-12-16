// Contractor leader: answer an NC (non-conformance) or CC (client complaint) case.
import { startTutorial, SUBMIT, PHOTO } from '../../lib.mjs';

export async function recordReply({ slug, type, label, example }) {
    const t = await startTutorial(slug, 'contractor-leader');
    const { page } = t;
    const tab = (name) => page.locator('nav.fixed button').filter({ hasText: name }).first();
    const code = new RegExp(`/${type.toUpperCase()}/`);

    await t.shot('Tap Cases', tab('Cases'), { sub: 'The number shows how many are waiting for your reply.', noScroll: true });
    await tab('Cases').click();
    await t.settle(800);
    const item = page.locator('main a').filter({ hasText: code }).filter({ hasText: /Awaiting reply|Returned/i }).first();
    const codeText = (await item.innerText()).match(/[A-Z]+\/[A-Z]+\/\d+/)?.[0];
    await t.shot(`Open the ${label}`, item, { sub: `${type.toUpperCase()} codes are ${label}s. Awaiting reply means it is your turn.` });
    await item.click();
    await t.settle(900);

    const finding = page.locator('main').getByText('Case status', { exact: false }).first()
        .locator('xpath=ancestor::div[contains(@class,"rounded")][1]');
    await t.shot('Read what the inspector found', finding, { sub: 'Check the finding, location and photos. Open the inspection for more.', noTap: true });
    const box = page.locator('#case-response');
    await t.shot('Write the action you took', box, { sub: 'What happened, and what you did so it does not happen again.' });
    await box.fill(example);
    await t.shot('Add evidence photos', page.locator('#case-photo'), { sub: 'A photo of the fix, for example the area after it was corrected.' });
    await page.locator('#case-photo').setInputFiles(PHOTO);
    await page.waitForTimeout(700);
    const send = page.locator('main button[type=submit]:has-text("reply")');
    await t.shot('Tap Submit reply', send, { sub: 'The inspector then checks your reply.' });

    if (SUBMIT) {
        await send.click();
        await t.settle(2000);
        const status = page.locator('main').getByText(/Replied|Awaiting review|Submitted|Under review|Waiting for/i).first();
        const target = (await status.count()) ? status : page.locator('main h2').first();
        await t.shot('Done! Reply sent', target, {
            sub: 'If it comes back as Returned, read the comment, fix it and resubmit.',
            final: true,
        });
    }
    await t.finish({ case: codeText });
}

// Contractor leader: reply to a CC case. node tutorials/contractor-reply-cc.mjs [--submit]
import { recordReply } from './shared/reply-case.mjs';

await recordReply({
    slug: 'contractor-reply-cc',
    type: 'cc',
    label: 'client complaint',
    example: 'Workers without helmets were stopped and given helmets. Helmet check added to the morning briefing.',
});

// Contractor leader: reply to an NC case. node tutorials/contractor-reply-nc.mjs [--submit]
import { recordReply } from './shared/reply-case.mjs';

await recordReply({
    slug: 'contractor-reply-nc',
    type: 'nc',
    label: 'non-conformance',
    example: 'Loose cables were tied up and moved off the walkway. Wiring team briefed on cable management before work today.',
});

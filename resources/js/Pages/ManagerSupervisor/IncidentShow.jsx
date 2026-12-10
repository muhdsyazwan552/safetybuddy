import ImageViewer, { isImageUrl } from '@/Components/shared/ImageViewer';
import BackLink from '@/Components/shared/BackLink';
import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { ArrowLeft, FileText, Users, ShieldAlert, MessageSquare, Send, CheckCircle2, RotateCcw, Loader2 } from 'lucide-react';
import ReviewLayout from '@/Layouts/ReviewLayout';
import { SectionCard, InfoRow } from '@/Components/inspector/kit';
import { incidentTone } from './Incidents';
import ReviewProgress from '@/Components/shared/ReviewProgress';
import HeroMeta from '@/Components/shared/HeroMeta';
import PdfButton from '@/Components/shared/PdfButton';

// status text colours that stay readable on the dark header
const HERO_TONE = { open: 'text-rose-300', inprogress: 'text-amber-300', closed: 'text-emerald-400' };

function ResponsePanel({ i, can_review, can_approve, can_reopen }) {
    const [text, setText] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const closed = i.status === 'closed';
    const verifying = i.status === 'open' && can_review;
    const approving = i.status === 'inprogress' && can_approve;
    // what the signed-in person is being asked to do, in plain words
    const task = verifying
        ? { title: 'Your action: verify this incident', help: 'Check the details and evidence, write your reply, then verify. It goes to the manager for approval.' }
        : approving
            ? { title: 'Your action: approve this incident', help: 'The supervisor has verified it. Write your reply, then approve. Approving closes the incident.' }
            : null;

    const act = (action) => {
        setBusy(true);
        setError('');
        router.post(`/review/incidents/${i.id}/${action}`, { message: text }, {
            preserveScroll: true,
            onSuccess: () => setText(''),
            onError: (e) => setError(e.message || Object.values(e)[0] || 'Action failed.'),
            onFinish: () => setBusy(false),
        });
    };

    return (
        <SectionCard title={`Review and approval (${i.responses.length})`} icon={MessageSquare}>
            {i.responses.length === 0 ? (
                !task && <p className="text-sm text-gray-500">Awaiting supervisor review.</p>
            ) : (
                <ul className="space-y-4">
                    {i.responses.map((r) => {
                        const approved = ['closed', 'approved'].includes(r.type);
                        const label = approved ? 'Approved' : r.type === 'reopened' ? 'Reopened' : 'Reviewed';

                        return (
                            <li key={r.id}>
                                <div className={`inline-block max-w-full rounded-2xl rounded-tl-md px-4 py-2.5 ${approved ? 'bg-emerald-50' : r.type === 'reopened' ? 'bg-amber-50' : 'bg-gray-100'}`}>
                                    <p className="text-sm font-bold text-gray-900">{r.by}</p>
                                    {r.message && <p className="whitespace-pre-wrap break-words text-sm text-gray-800">{r.message}</p>}
                                </div>
                                <p className="mt-1 text-xs text-gray-500">{label}{r.role ? ` · ${r.role}` : ''}{r.at ? ` · ${r.at}` : ''}</p>
                            </li>
                        );
                    })}
                </ul>
            )}
            {task && (
                <div className={`space-y-3 ${i.responses.length ? 'mt-5 border-t border-gray-100 pt-4' : ''}`}>
                    <div>
                        <p className="text-sm font-extrabold text-gray-900">{task.title}</p>
                        <p className="mt-0.5 text-sm text-gray-600">{task.help}</p>
                    </div>
                    <textarea
                        rows={3}
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        aria-label={verifying ? 'Verification reply' : 'Approval reply'}
                        placeholder={verifying ? 'Write your verification reply…' : 'Write your approval reply…'}
                        className="w-full rounded-2xl border border-gray-200 px-4 py-3 text-sm focus:border-brand-500 focus:ring-4 focus:ring-brand-500/20"
                    />
                    {error && <p className="text-xs font-medium text-red-500">{error}</p>}
                    <div className="flex flex-wrap gap-2">
                        {verifying && <button type="button" disabled={busy || text.trim().length < 3} onClick={() => act('respond')} className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40">
                            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Verify and send reply
                        </button>}
                        {approving && <button type="button" disabled={busy || text.trim().length < 3} onClick={() => act('close')} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40">
                            <CheckCircle2 className="h-4 w-4" /> Approve and close incident
                        </button>}
                    </div>
                    <p className="text-xs text-gray-400">Type at least 3 characters to enable the button. The inspector who reported it can read your reply.</p>
                </div>
            )}

            {closed && can_reopen && (
                <div className="mt-4">
                    <p className="mb-2 text-sm text-gray-600">This incident is approved and closed. Reopen it if it needs more action.</p>
                    <button type="button" disabled={busy} onClick={() => act('reopen')} className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-white px-4 py-2.5 text-sm font-bold text-amber-700 disabled:opacity-40">
                        <RotateCcw className="h-4 w-4" /> Reopen incident
                    </button>
                </div>
            )}
        </SectionCard>
    );
}

// The page content, shared with the inspector's read-only incident page
export function IncidentDetail({ incident: i, canReview = false, canApprove = false, canReopen = false, backHref = '/review/incidents' }) {
    const tone = incidentTone(i.status);

    return (
            <div className="mx-auto max-w-3xl space-y-5 px-4 pb-10 pt-5">
                <div className="flex items-center justify-between gap-3">
                    <BackLink href={backHref} className="inline-flex items-center gap-2 text-sm font-bold text-gray-500">
                        <ArrowLeft className="h-4 w-4" /> Back
                    </BackLink>
                    {i.status === 'closed' && <PdfButton href={`/pdf/incident/${i.id}`} />}
                </div>

                <div className="rounded-3xl bg-gradient-to-br from-ink-950 via-ink-900 to-ink-700 p-5 text-white shadow-lg">
                    <div className="min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-widest text-brand-400">Incident {i.series_code}</p>
                        <h1 className="mt-1 text-xl font-extrabold leading-tight">{i.type || 'Incident'}</h1>
                        <HeroMeta rows={[
                            ['Project', i.project || '-'],
                            ['Subcontractor', i.subcon || '-'],
                            ['Date', i.date || '-'],
                            ['Status', <span key="s" className={`font-extrabold uppercase tracking-wide ${HERO_TONE[i.status] || HERO_TONE.open}`}>{tone.label}</span>],
                        ]} />
                    </div>
                </div>
                <ReviewProgress kind="incident" status={i.status} />
                <ResponsePanel i={i} can_review={canReview} can_approve={canApprove} can_reopen={canReopen} />

                <SectionCard title="Incident details" icon={FileText}>
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                        <InfoRow label="Project">{i.project}</InfoRow>
                        <InfoRow label="Contractor / subcontractor">{i.subcon}</InfoRow>
                        <InfoRow label="Reported by">{i.reported_by}</InfoRow>
                        <InfoRow label="Responsible person">{i.responsible}</InfoRow>
                        <InfoRow label="Date">{i.date}</InfoRow>
                        <InfoRow label="Location">{i.location}</InfoRow>
                        <InfoRow label="Injury type">{i.injury}</InfoRow>
                        <InfoRow label="Body part affected">{i.body_part}</InfoRow>
                        {i.reviewed_by && <InfoRow label="Reviewed by">{i.reviewed_by}</InfoRow>}
                        <div className="sm:col-span-2"><InfoRow label="Incident description"><span className="whitespace-pre-wrap">{i.description}</span></InfoRow></div>
                        <InfoRow label="Immediate cause">{i.immediate_cause}</InfoRow>
                        <InfoRow label="Underlying cause">{i.underlying_cause}</InfoRow>
                        <InfoRow label="Immediate action taken">{i.immediate_action}</InfoRow>
                        <InfoRow label="Corrective / preventive action">{i.corrective}</InfoRow>
                    </div>
                </SectionCard>
                {i.involved.length > 0 && (
                    <SectionCard title={`Subcontractor staff involved (${i.involved.length})`} icon={Users}>
                        <ul className="divide-y divide-gray-100">
                            {i.involved.map((p) => (
                                <li key={p.id} className="flex items-center justify-between py-2.5 text-sm">
                                    <span className="font-semibold text-gray-800">{p.name}</span>
                                    {p.role && <span className="text-xs text-gray-400">{p.role}</span>}
                                </li>
                            ))}
                        </ul>
                    </SectionCard>
                )}

                {i.attachments.length > 0 && (
                    <SectionCard title="Evidence" icon={ShieldAlert}>
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                            {i.attachments.map((src, n) => (isImageUrl(src) ? (
                                <ImageViewer key={src} src={src} label={`Evidence ${n + 1}`} className="block aspect-[4/3] w-full overflow-hidden rounded-2xl border border-gray-200">
                                    <img src={src} alt={`Evidence ${n + 1}`} className="h-full w-full object-cover" />
                                </ImageViewer>
                            ) : (
                                <a key={src} href={src} target="_blank" rel="noreferrer" className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-2xl bg-ink-900 p-3 text-center text-sm font-bold text-brand-400">
                                    <FileText className="h-6 w-6" /> Open attachment {n + 1}
                                </a>
                            )))}
                        </div>
                        <p className="mt-2 text-xs text-gray-400">Tap a photo to view it full size.</p>
                    </SectionCard>
                )}
            </div>
    );
}

export default function IncidentShow({ incident, can_review_incident, can_approve_incident, can_reopen_incident }) {
    return (
        <ReviewLayout title="Incident">
            <Head title={`Incident ${incident.series_code || ''}`.trim()} />
            <IncidentDetail incident={incident} canReview={can_review_incident} canApprove={can_approve_incident} canReopen={can_reopen_incident} />
        </ReviewLayout>
    );
}

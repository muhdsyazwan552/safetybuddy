import ImageViewer from '@/Components/shared/ImageViewer';
import BackLink from '@/Components/shared/BackLink';
import React, { useId, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import AppLayout from '@/Pages/Admin/Company/Safety/Layout';
import ReviewProgress from '@/Components/shared/ReviewProgress';
import { EvalBadge, StatusBadge, fmtDate, storageUrl } from '@/Components/inspector/kit';

const panelClass = 'overflow-hidden rounded-xl border border-slate-200 bg-white';
const recordLinkClass = 'font-semibold text-brand-800 underline decoration-transparent underline-offset-2 hover:decoration-current';
const dateTimeOptions = { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' };

function ReviewPanel({ inspection, can }) {
    const [busy, setBusy] = useState(false);
    const [comment, setComment] = useState('');
    const [error, setError] = useState('');
    const [returning, setReturning] = useState(false);
    const reasonId = useId();
    const base = `/inspections/${inspection.id}`;

    const act = (action, data = {}) => {
        setBusy(true);
        setError('');
        router.post(`${base}/${action}`, data, {
            preserveScroll: true,
            onSuccess: () => {
                setComment('');
                setReturning(false);
            },
            onError: (e) => setError(e.comment || 'Could not update the inspection.'),
            onFinish: () => setBusy(false),
        });
    };

    const decisions = [
        ['Verified by', inspection.verifier?.name, inspection.verified_at],
        ['Approved by', inspection.approver?.name, inspection.approved_at],
    ].filter(([, name, at]) => name || at);
    const hasActions = can.verify || can.approve || can.reject;
    const wasReturned = inspection.status === 'rejected' && inspection.review_comment;

    return (
        <div className={panelClass}>
            <ReviewProgress kind="inspection" status={inspection.status} className="!rounded-none !border-0 !p-5" />
            {(decisions.length > 0 || wasReturned || hasActions) && (
                <div className="space-y-4 border-t border-slate-200 p-5">
                    {decisions.length > 0 && (
                        <dl className="space-y-3 text-sm">
                            {decisions.map(([label, name, at]) => (
                                <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                                    <dt className="text-slate-600">{label}</dt>
                                    <dd className="font-semibold text-slate-900">{[name, at && fmtDate(at, dateTimeOptions)].filter(Boolean).join(' · ')}</dd>
                                </div>
                            ))}
                        </dl>
                    )}
                    {wasReturned && <p className="whitespace-pre-wrap break-words rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-800">{inspection.review_comment}</p>}
                    {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
                    {returning && can.reject ? (
                        <form onSubmit={(event) => {
                            event.preventDefault();
                            if (!busy && comment.trim()) act('reject', { comment });
                        }} className="space-y-3">
                            <label htmlFor={reasonId} className="block text-sm font-semibold text-slate-800">Reason for returning</label>
                            <textarea
                                id={reasonId}
                                rows={3}
                                maxLength={1000}
                                required
                                autoFocus
                                value={comment}
                                onChange={(event) => setComment(event.target.value)}
                                className="block w-full rounded-lg border-slate-300 text-sm focus:border-brand-500 focus:ring-brand-500"
                            />
                            <div className="flex flex-wrap items-center gap-2">
                                <button type="submit" disabled={busy || !comment.trim()} className="rounded-lg bg-red-700 px-3 py-2 text-sm font-bold text-white hover:bg-red-800 disabled:opacity-50">Return to inspector</button>
                                <button type="button" disabled={busy} onClick={() => { setReturning(false); setError(''); }} className="px-3 py-2 text-sm font-semibold text-slate-700 hover:underline">Cancel</button>
                            </div>
                        </form>
                    ) : hasActions && (
                        <div className="flex flex-wrap items-center gap-2">
                            {can.verify && <button type="button" disabled={busy} onClick={() => act('verify')} className="rounded-lg bg-brand-400 px-4 py-2 text-sm font-bold text-ink-950 hover:bg-brand-500 disabled:opacity-50">Verify</button>}
                            {can.approve && <button type="button" disabled={busy} onClick={() => act('approve')} className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50">Approve</button>}
                            {can.reject && <button type="button" disabled={busy} onClick={() => { setReturning(true); setError(''); }} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:border-red-300 hover:text-red-700 disabled:opacity-50">Return to inspector</button>}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default function Inspection_Show({ inspection, category, inspectee, photos = [], can = {} }) {
    const linkedCase = inspection.non_conformance ?? inspection.client_complaint;
    const caseType = inspection.non_conformance ? 'nc' : 'cc';
    const toolbox = inspection.toolbox_talk;
    const reference = inspection.code || `Inspection #${inspection.id}`;
    const urls = photos.filter(Boolean).map(storageUrl);
    const details = [
        ['Company', inspection.company?.name],
        ['Project', inspection.project?.name],
        ['Subcontractor', inspection.subcon_company?.name],
        ['Location', inspection.location],
        ['Inspection category', category],
        ['Inspection item code', inspection.topic?.code],
        ['Inspected by', inspection.inspector?.name],
        ['Inspected worker', inspectee],
        ['Inspection date', fmtDate(inspection.inspection_date)],
        ['Created on', fmtDate(inspection.created_at, dateTimeOptions)],
        ['Last updated', fmtDate(inspection.updated_at, dateTimeOptions)],
        ['Toolbox talk', toolbox && (
            <Link href={`/toolbox-talks/${toolbox.id}`} className={recordLinkClass}>{toolbox.code || 'View toolbox talk'}</Link>
        )],
        ['Linked case', linkedCase && (
            <Link href={`/case/${caseType}/${linkedCase.id}`} className={recordLinkClass}>{linkedCase.code || 'View linked case'}</Link>
        )],
    ];

    return (
        <AppLayout title="Inspection Details">
            <Head title={reference} />

            <div className="mx-auto max-w-[1440px] space-y-5 pb-8">
                <header className="border-b border-slate-300 pb-5">
                    <BackLink href="/inspection" className="inline-flex min-h-9 items-center gap-2 text-sm font-semibold text-slate-700 hover:text-ink-950">
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to inspections
                    </BackLink>
                    <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
                        <div className="min-w-0">
                            <p className="text-xs font-semibold tracking-wide text-slate-600">{reference}</p>
                            <h1 className="mt-1 break-words text-2xl font-extrabold tracking-tight text-ink-950 sm:text-3xl">{inspection.topic?.name || 'Inspection details'}</h1>
                        </div>
                        <div className="flex flex-wrap gap-x-5 gap-y-3">
                            <div className="space-y-1">
                                <p className="text-xs font-medium text-slate-600">Evaluation</p>
                                <EvalBadge value={inspection.evaluation} className="!text-xs" />
                            </div>
                            <div className="space-y-1">
                                <p className="text-xs font-medium text-slate-600">Inspection status</p>
                                <StatusBadge value={inspection.status} className="!text-xs" />
                            </div>
                        </div>
                    </div>
                </header>

                <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(300px,0.42fr)]">
                    <section className={panelClass} aria-labelledby="record-details">
                        <h2 id="record-details" className="px-5 py-4 text-base font-bold text-ink-950 sm:px-6">Inspection details</h2>
                        <dl className="grid border-t border-slate-200 sm:grid-cols-2">
                            {details.map(([label, value]) => (
                                <div key={label} className="min-w-0 border-b border-slate-200 px-5 py-3 sm:px-6 sm:odd:border-r sm:odd:last:col-span-2 sm:odd:last:border-r-0">
                                    <dt className="text-xs font-medium text-slate-600">{label}</dt>
                                    <dd className="mt-1 break-words text-sm font-semibold text-slate-900">{value || '—'}</dd>
                                </div>
                            ))}
                        </dl>
                        <div className="px-5 py-4 sm:px-6">
                            <h3 className="text-sm font-bold text-ink-950">Finding</h3>
                            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700">
                                {inspection.description || 'No observations recorded.'}
                            </p>
                        </div>
                    </section>

                    <div className="min-w-0 space-y-5">
                        <ReviewPanel key={inspection.id} inspection={inspection} can={can} />

                        <section className={panelClass} aria-labelledby="inspection-evidence">
                            <h2 id="inspection-evidence" className="border-b border-slate-200 px-5 py-4 text-base font-bold text-ink-950">
                                Evidence photos{urls.length > 0 && ` (${urls.length})`}
                            </h2>
                            <div className="px-5 py-4">
                                {urls.length > 0 ? (
                                    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-4">
                                        {urls.map((src, index) => (
                                            <ImageViewer key={`${src}-${index}`} src={src} label={`Inspection photo ${index + 1}`}
                                                className="group overflow-hidden rounded-lg border border-slate-200 bg-slate-50 focus-visible:ring-2 focus-visible:ring-brand-500">
                                                <img src={src} alt={`Inspection evidence ${index + 1}`} loading="lazy"
                                                    className="block aspect-[4/3] w-full object-contain transition group-hover:opacity-90" />
                                            </ImageViewer>
                                        ))}
                                    </div>
                                ) : <p className="text-sm text-slate-600">No photos attached.</p>}
                            </div>
                        </section>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}

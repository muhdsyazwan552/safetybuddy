import ImageViewer from '@/Components/shared/ImageViewer';
import BackLink from '@/Components/shared/BackLink';
// Site visit detail: toolbox talk first, then the inspections. Shared by the admin and the review portal.
import React from 'react';
import SeriesCode from './SeriesCode';
import { Link } from '@inertiajs/react';
import { ArrowLeft, HardHat, ClipboardCheck, Users, ChevronRight } from 'lucide-react';
import { EVAL, REVIEW_STATUS, EvalBadge, StatusBadge, SectionCard, InfoRow, fmtDate } from '@/Components/inspector/kit';
import ReviewProgress from '@/Components/shared/ReviewProgress';
import HeroMeta, { HeroStatus } from '@/Components/shared/HeroMeta';
import PdfButton from '@/Components/shared/PdfButton';

const detailLinkClass = 'flex w-full items-center justify-center gap-2 rounded-2xl bg-ink-900 px-5 py-3 text-sm font-bold text-brand-400 shadow-sm transition hover:bg-ink-800 sm:ml-auto sm:w-auto sm:min-w-[260px]';
const desktopPanel = 'min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white';
const desktopDetailLink = 'inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-ink-950 hover:border-brand-500 hover:bg-brand-50';

// Plain coloured text (no badge) so the value stands out; the colour comes from the badge palette in kit.
const textColor = (badge, fallback = 'text-gray-600') => (badge || '').split(' ').find((c) => c.startsWith('text-')) || fallback;

function StatusText({ value }) {
    const s = REVIEW_STATUS[value || 'pending_verification'];
    return <span className={`text-base font-extrabold uppercase tracking-wide ${textColor(s.badge)}`}>{s.label}</span>;
}

function EvalText({ value }) {
    const ev = EVAL[value];
    return <span className={`text-base font-extrabold uppercase tracking-wide ${textColor(ev?.badge)}`}>{ev?.label || value || '-'}</span>;
}

// buttons of one card (edit / fix / delete); nothing is drawn when the card has none
const actionsRow = (buttons, extra = '') => (buttons
    ? <div className={`${extra} flex flex-wrap justify-end gap-2 border-t border-gray-100 pt-4`}>{buttons}</div>
    : null);

function DesktopSection({ title, children }) {
    return (
        <section className={desktopPanel}>
            <h2 className="border-b border-slate-200 px-5 py-4 text-base font-bold text-ink-950 sm:px-6">{title}</h2>
            <div className="p-5 sm:px-6">{children}</div>
        </section>
    );
}

function DesktopField({ label, children }) {
    return (
        <div className="min-w-0">
            <p className="text-xs font-medium text-slate-600">{label}</p>
            <div className="mt-1 break-words text-sm font-semibold text-slate-900">{children}</div>
        </div>
    );
}

export default function VisitDetail({ visit, backHref, inspectionHref, toolboxHref, talkActions, inspectionActions, children, desktop = false }) {
    const t = visit.talk;
    const RecordSection = desktop ? DesktopSection : SectionCard;
    const Field = desktop ? DesktopField : InfoRow;
    const canGenerate = visit.status === 'approved' && /^(talk|insp)-[0-9]+$/.test(visit.key);
    const reportButton = canGenerate && <PdfButton href={`/pdf/visit/${visit.key}`} />;
    const records = (
        <div className="min-w-0 space-y-5">
            {/* 1 · Toolbox talk */}
            <RecordSection title={desktop ? 'Toolbox talk' : '1 · Toolbox talk'} icon={HardHat}>
                {!t ? (
                    <p className="text-sm text-gray-500">No toolbox talk was recorded for this visit.</p>
                ) : (
                    <div className="space-y-5">
                        <SeriesCode code={t.series_code} className="block text-xs" />

                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                            <Field label="Status">{desktop ? <StatusBadge value={t.status} /> : <StatusText value={t.status} />}</Field>
                            <Field label={desktop ? 'Conducted' : 'Toolbox talk'}>
                                <span className={`${desktop ? 'text-sm font-semibold' : 'text-base font-extrabold uppercase tracking-wide'} ${t.conducted ? 'text-emerald-700' : 'text-red-700'}`}>
                                    {t.conducted ? 'Conducted' : 'Not conducted'}
                                </span>
                            </Field>
                            <Field label={desktop ? 'Attendee count' : 'Attendees / SP SAMPLING'}>
                                <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4 text-gray-400" />{t.attended}</span>
                            </Field>
                            {t.conducted && <Field label="Categories">{t.categories.length ? t.categories.join(', ') : '-'}</Field>}
                        </div>

                        {!t.conducted && t.sp_sampled !== null && (
                            <div className="grid grid-cols-3 gap-3 rounded-2xl bg-gray-50 p-4 text-center">
                                <div><p className="text-xl font-extrabold text-gray-900">{t.sp_sampled}</p><p className="text-xs text-gray-500">Sampled</p></div>
                                <div><p className="text-xl font-extrabold text-gray-900">{t.sp_not_registered}</p><p className="text-xs text-gray-500">Not registered</p></div>
                                <div><p className={`text-xl font-extrabold ${t.sp_compliance == null ? 'text-slate-600' : t.sp_compliance >= 80 ? 'text-emerald-600' : 'text-red-600'}`}>{t.sp_compliance == null ? '—' : `${t.sp_compliance}%`}</p><p className="text-xs text-gray-500">SP compliance</p></div>
                            </div>
                        )}

                        {t.attendees?.length > 0 && (
                            <div>
                                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-gray-400">Attendee names</p>
                                <div className="flex flex-wrap gap-1.5">
                                    {t.attendees.map((n) => <span key={n} className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-700">{n}</span>)}
                                </div>
                            </div>
                        )}

                        {(t.img_group || t.img_attendance) && (
                            <div className="grid grid-cols-2 gap-3">
                                {[['Group photo', t.img_group], ['Attendance sheet', t.img_attendance]].map(([label, src]) => src && (
                                    <ImageViewer key={label} src={src} label={label} className="block overflow-hidden rounded-2xl border border-gray-200">
                                        <img src={src} alt={label} className={`aspect-video w-full ${desktop ? 'bg-slate-50 object-contain' : 'object-cover'}`} />
                                        <span className="block bg-gray-50 px-3 py-1.5 text-xs font-semibold text-gray-600">{label}</span>
                                    </ImageViewer>
                                ))}
                            </div>
                        )}

                        {t.review_comment && t.status === 'rejected' && (
                            <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">Returned: {t.review_comment}</p>
                        )}

                        {toolboxHref && t.id && (
                            <div className="border-t border-gray-100 pt-4">
                                <Link href={toolboxHref(t)} className={detailLinkClass}>
                                    View toolbox talk detail <ChevronRight className="h-4 w-4" />
                                </Link>
                            </div>
                        )}

                        {t.id && actionsRow(talkActions?.(t))}
                    </div>
                )}
            </RecordSection>

            {/* 2 · Inspections */}
            <RecordSection title={`${desktop ? '' : '2 · '}Inspections (${visit.inspections.length})`} icon={ClipboardCheck}>
                {visit.inspections.length === 0 ? (
                    <p className="text-sm text-gray-500">No inspection was recorded for this visit.</p>
                ) : (
                    <div className="space-y-3">
                        {visit.inspections.map((i) => {
                            const detailHref = inspectionHref?.(i);
                            const editActions = inspectionActions?.(i);

                            return (
                                <article key={i.id} className={desktop ? 'rounded-lg border border-slate-200 p-4' : 'rounded-2xl border border-gray-100 p-4'}>
                                    <div>
                                        <SeriesCode code={i.series_code} className="block" />
                                        <h3 className="text-[15px] font-bold text-gray-900">{i.topic || 'Inspection'}</h3>
                                    </div>
                                    <div className="mt-4 grid grid-cols-2 gap-4">
                                        <Field label="Location">{i.location || '-'}</Field>
                                        <Field label="Subcontractor">{i.subcon || '-'}</Field>
                                        <Field label="Inspection status">{desktop ? <StatusBadge value={i.status} /> : <StatusText value={i.status} />}</Field>
                                        <Field label="Evaluation">{desktop ? <EvalBadge value={i.evaluation} /> : <EvalText value={i.evaluation} />}</Field>
                                        {desktop && (
                                            <>
                                                <Field label="Inspection date">{fmtDate(i.date)}</Field>
                                                {i.verifier && <Field label="Verified by">{i.verifier}</Field>}
                                                {i.approver && <Field label="Approved by">{i.approver}</Field>}
                                            </>
                                        )}
                                        {i.description && (
                                            <div className="col-span-2">
                                                <Field label={desktop ? 'Finding' : 'Comment'}><span className="whitespace-pre-wrap break-words">{i.description}</span></Field>
                                            </div>
                                        )}
                                    </div>

                                    {i.photos?.length > 0 && (
                                        <div className={`mt-3 flex gap-2 ${desktop ? 'flex-wrap' : 'overflow-x-auto'}`}>
                                            {i.photos.map((p, index) => (
                                                <ImageViewer key={`${p}-${index}`} src={p} label={`Inspection photo ${index + 1}`} className={`shrink-0 overflow-hidden rounded-lg border border-slate-200 ${desktop ? 'h-24 w-32 bg-slate-50' : 'h-16 w-16'}`}>
                                                    <img src={p} alt="" loading="lazy" className={`h-full w-full ${desktop ? 'object-contain' : 'object-cover'}`} />
                                                </ImageViewer>
                                            ))}
                                        </div>
                                    )}
                                    {i.review_comment && i.status === 'rejected' && (
                                        <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">Returned: {i.review_comment}</p>
                                    )}

                                    {desktop ? (detailHref || editActions) && (
                                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
                                            {detailHref && <Link href={detailHref} className={desktopDetailLink}>
                                                View inspection detail <ChevronRight className="h-4 w-4" aria-hidden="true" />
                                            </Link>}
                                            {editActions}
                                        </div>
                                    ) : detailHref && (
                                        <div className="mt-4 border-t border-gray-100 pt-4">
                                            <Link href={detailHref} className={detailLinkClass}>
                                                View inspection detail <ChevronRight className="h-4 w-4" />
                                            </Link>
                                        </div>
                                    )}

                                    {!desktop && actionsRow(editActions, 'mt-4')}
                                </article>
                            );
                        })}
                    </div>
                )}
            </RecordSection>
        </div>
    );

    if (desktop) {
        return (
            <div className="mx-auto max-w-[1440px] space-y-5 pb-8 [container-type:inline-size]">
                <header className="border-b border-slate-300 pb-5">
                    <BackLink href={backHref} className="inline-flex min-h-9 items-center gap-2 text-sm font-semibold text-slate-700 hover:text-ink-950">
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to site visits
                    </BackLink>
                    <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
                        <div className="min-w-0">
                            <p className="text-xs font-semibold tracking-wide text-slate-600">Toolbox talk &amp; inspection</p>
                            <h1 className="mt-1 break-words text-2xl font-extrabold tracking-tight text-ink-950 sm:text-3xl">{visit.project || 'Site visit'}</h1>
                        </div>
                        <div className="flex flex-wrap items-end gap-4">
                            <DesktopField label="Visit status"><StatusBadge value={visit.status} className="!text-xs" /></DesktopField>
                            {reportButton}
                        </div>
                    </div>
                </header>

                <div className="grid items-start gap-5 [@container_(min-width:760px)]:grid-cols-[minmax(0,1fr)_minmax(280px,0.42fr)]">
                    {records}
                    <aside aria-label="Visit details and review" className="min-w-0 space-y-5">
                        <DesktopSection title="Visit details">
                            <div className="grid grid-cols-2 gap-x-4 gap-y-4">
                                <DesktopField label="Date">{fmtDate(visit.date)}</DesktopField>
                                <DesktopField label="Inspector">{visit.by || '—'}</DesktopField>
                            </div>
                        </DesktopSection>
                        <ReviewProgress kind="visit" status={visit.status} className="!rounded-xl !border-slate-200 !p-5" />
                        {children}
                    </aside>
                </div>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
            <BackLink href={backHref} className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-gray-800">
                <ArrowLeft className="h-4 w-4" /> Back
            </BackLink>

            {/* hero */}
            <div className="rounded-3xl bg-gradient-to-br from-ink-950 via-ink-900 to-ink-700 p-5 text-white shadow-lg sm:p-7">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-widest text-brand-400">Toolbox talk &amp; Inspection</p>
                        <h1 className="mt-1 text-2xl font-extrabold leading-tight">{visit.project || '-'}</h1>
                        <HeroMeta rows={[
                            ['Date', fmtDate(visit.date, { day: 'numeric', month: 'long', year: 'numeric' })],
                            ['Inspector', visit.by || '-'],
                            ['Status', <HeroStatus key="s" value={visit.status} />],
                        ]} />
                    </div>
                </div>
            </div>

            <ReviewProgress kind="visit" status={visit.status} />

            {canGenerate && (
                <div className="flex justify-end">{reportButton}</div>
            )}

            {children}

            {records}
        </div>
    );
}

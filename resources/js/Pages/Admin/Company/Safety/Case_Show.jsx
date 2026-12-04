// One non-conformance / client complaint of the company: full detail, with close / reopen for the admin.
import React, { useEffect, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AppLayout from '@/Pages/Admin/Company/Safety/Layout';
import ReviewProgress from '@/Components/shared/ReviewProgress';
import { Card, Fields, Files, History, PageHeader } from '@/Components/shared/AdminDetail';
import { caseStateOf } from '@/Components/shared/caseState';
import { EVAL, fmtDate } from '@/Components/inspector/kit';
import { showAlert } from '@/Helpers/alert';

function StatusActions({ item }) {
    const [comment, setComment] = useState('');
    const [busy, setBusy] = useState(false);
    const closed = item.state === 'closed';
    const locked = closed && ['verified', 'approved'].includes(item.inspection?.approval);
    const waiting = !closed && item.state !== 'responded';
    const base = item.type === 'nc' ? 'non-conformances' : 'client-complaints';

    const change = async () => {
        const confirmed = await showAlert.confirm(`Are you sure you want to ${closed ? 'reopen' : 'close'} this case?`, 'Confirm action');
        if (!confirmed) return;
        setBusy(true);
        router.patch(`/${base}/${item.id}/status`, { status: closed ? 'open' : 'closed', comment: comment.trim() || null }, {
            preserveScroll: true,
            onSuccess: () => setComment(''),
            onError: (errors) => showAlert.error(Object.values(errors)[0] || 'Failed to update status.'),
            onFinish: () => setBusy(false),
        });
    };

    return (
        <Card title="Your action">
            {locked ? (
                <p className="text-sm text-gray-500">This case is closed and its inspection is already verified or approved, so it cannot be reopened.</p>
            ) : waiting ? (
                <p className="text-sm text-gray-500">The case can be closed after the contractor submits a corrective action.</p>
            ) : (
                <div className="space-y-3">
                    <textarea
                        rows={3}
                        maxLength={1000}
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        aria-label="Comment"
                        placeholder={closed ? 'Reopening comment (optional)' : 'Closing comment (optional)'}
                        className="w-full rounded-2xl border border-gray-200 px-4 py-3 text-sm focus:border-brand-500 focus:ring-4 focus:ring-brand-500/20"
                    />
                    <button type="button" disabled={busy} onClick={change} className={`rounded-xl px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40 ${closed ? 'bg-amber-600' : 'bg-emerald-600'}`}>
                        {busy ? 'Updating…' : closed ? 'Reopen case' : 'Close case'}
                    </button>
                </div>
            )}
        </Card>
    );
}

const photoUrl = (p) => (p?.startsWith('http') || p?.startsWith('/') ? p : `/storage/${p}`);
const linkClass = 'block rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-blue-600 hover:bg-slate-50';

export default function Case_Show({ item }) {
    const { flash } = usePage().props;
    const isNc = item.type === 'nc';
    const i = item.inspection || {};
    const kind = isNc ? 'Non-conformance' : 'Client complaint';
    const closed = item.state === 'closed';
    const note = item.return_reason || (closed ? item.comment : null);

    useEffect(() => {
        if (flash?.success) showAlert.success(flash.success);
        if (flash?.error) showAlert.error(flash.error);
    }, [flash]);

    const history = [
        (item.verifier || item.verified_at) && { key: 'verify', name: item.verifier || 'Supervisor', meta: `Verified the inspection · ${fmtDate(item.verified_at)}` },
        (item.approver || item.approved_at) && { key: 'approve', name: item.approver || 'Manager', meta: `Approved the inspection · ${fmtDate(item.approved_at)}` },
        note && { key: 'note', name: item.reviewer || item.reviewer_role, meta: item.return_reason ? 'Returned for action' : `Closed · ${fmtDate(item.date_close)}`, text: note },
    ].filter(Boolean);

    return (
        <AppLayout title={`${kind} Detail`}>
            <Head title={`${kind} ${item.series_code || ''}`.trim()} />
            <div className="mx-auto max-w-7xl space-y-6 px-4 pb-10 lg:px-8">
                <PageHeader
                    backHref={isNc ? '/non-conformance' : '/client-complaint'}
                    code={item.series_code || `#${item.id}`}
                    title={i.topic || kind}
                    status={caseStateOf(item).label}
                    statusClass={caseStateOf(item).badge}
                    pdfHref={`/pdf/case/${item.type}/${item.id}`}
                />
                <ReviewProgress kind="case" record={item} />

                <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
                    <div className="space-y-6 lg:col-span-2">
                        <Card title="Case information">
                            <Fields rows={[
                                ['Project', i.project], ['Subcontractor', i.subcon], ['Inspection topic', i.topic],
                                ['Raised by (inspector)', i.inspector], ['Location', i.location], ['Inspection date', fmtDate(i.inspection_date)],
                                ['Date opened', fmtDate(item.date_open)], ['Date closed', closed ? fmtDate(item.date_close) : null],
                                ['Closed by', closed ? item.reviewer : null], ['Evaluation', EVAL[item.evaluation]?.label || item.evaluation],
                                ["Inspector's finding", i.description, true],
                            ]} />
                        </Card>
                        <Card title="Inspection photos">
                            <Files files={(i.photos || []).filter(Boolean).map(photoUrl)} label="Inspection photo" empty="No inspection photos." />
                        </Card>
                        <Card title="Action from subcontractor">
                            {item.subcon_response ? (
                                <div className="space-y-4">
                                    <Fields columns="" rows={[[
                                        [item.responded_by || 'Subcontractor', item.responded_at ? fmtDate(item.responded_at) : null].filter(Boolean).join(' · '),
                                        item.subcon_response,
                                    ]]} />
                                    <Files files={item.response_photos || []} label="Corrective action photo" empty="No photos with this reply." />
                                </div>
                            ) : <p className="text-sm text-slate-500">No action submitted yet.</p>}
                        </Card>
                    </div>

                    <div className="space-y-6">
                        <StatusActions item={item} />
                        <Card title="Supervisor and Manager">
                            <History entries={history} empty="No response yet." />
                        </Card>
                        <Card title="Related records">
                            <div className="space-y-2">
                                <Link href={`/inspections/${i.id}`} className={linkClass}>View inspection →</Link>
                                {item.visit_key && <Link href={`/site-visits/${item.visit_key}`} className={linkClass}>View toolbox talk & inspection →</Link>}
                            </div>
                        </Card>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}

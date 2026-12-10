// One incident of the company, as a desktop page (view only: verify / approve happen in the review portal).
import React from 'react';
import { Head } from '@inertiajs/react';
import AppLayout from '@/Pages/Admin/Company/Safety/Layout';
import ReviewProgress from '@/Components/shared/ReviewProgress';
import { Card, Fields, Files, History, PageHeader } from '@/Components/shared/AdminDetail';

const STATUS = {
    open: ['Submitted', 'border-rose-200 bg-rose-50 text-rose-700'],
    inprogress: ['Verified', 'border-amber-200 bg-amber-50 text-amber-700'],
    closed: ['Approved', 'border-emerald-200 bg-emerald-50 text-emerald-700'],
};
const ACTION = { closed: 'Approved', approved: 'Approved', reopened: 'Reopened' };

export default function Incident_Show({ incident: i }) {
    const state = i.status.replace(/\s+/g, '');
    const [status, statusClass] = STATUS[state] || STATUS.open;

    return (
        <AppLayout title="Incident Detail">
            <Head title={`Incident ${i.series_code || ''}`.trim()} />
            <div className="mx-auto max-w-7xl space-y-6 px-4 pb-10 lg:px-8">
                <PageHeader backHref="/incident-statistic" code={i.series_code} title={i.type || 'Incident'} status={status} statusClass={statusClass} pdfHref={state === 'closed' ? `/pdf/incident/${i.id}` : null} />
                <ReviewProgress kind="incident" status={i.status} />

                <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
                    <div className="space-y-6 lg:col-span-2">
                        <Card title="Incident information">
                            <Fields rows={[
                                ['Date', i.date], ['Project', i.project], ['Contractor / subcontractor', i.subcon],
                                ['Location', i.location], ['Injury type', i.injury], ['Body part affected', i.body_part],
                            ]} />
                        </Card>
                        <Card title="Case details">
                            <Fields columns="sm:grid-cols-2" rows={[
                                ['Incident description', i.description, true],
                                ['Immediate cause', i.immediate_cause], ['Underlying cause', i.underlying_cause],
                                ['Immediate action taken', i.immediate_action], ['Corrective / preventive action', i.corrective],
                            ]} />
                        </Card>
                        <Card title={`Evidence (${i.attachments.length})`}><Files files={i.attachments} /></Card>
                    </div>

                    <div className="space-y-6">
                        <Card title="People">
                            <Fields columns="" rows={[
                                ['Reported by', i.reported_by], ['Responsible person', i.responsible], ['Reviewed by', i.reviewed_by],
                                ['Subcontractor staff involved', i.involved.map((p) => (p.role ? `${p.name} (${p.role})` : p.name)).join('\n')],
                            ]} />
                        </Card>
                        <Card title="Review and approval">
                            <History empty="Awaiting supervisor verification." entries={i.responses.map((r) => ({
                                key: r.id, name: r.by, text: r.message,
                                meta: [ACTION[r.type] || 'Reviewed', r.role, r.at].filter(Boolean).join(' · '),
                            }))} />
                        </Card>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}

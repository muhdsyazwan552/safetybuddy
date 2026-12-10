import React from 'react';
import { Head } from '@inertiajs/react';
import { InspectionDetail } from '@/Pages/ManagerSupervisor/InspectionShow';

export default function ContractorInspectionDetail({ inspection, case_href }) {
    return (
        <main className="min-h-screen bg-gray-100">
            <Head title={`Inspection ${inspection.series_code || ''}`.trim()} />
            <InspectionDetail inspection={inspection} backHref={case_href} caseHref={() => case_href} showReviewDetails={false} />
        </main>
    );
}

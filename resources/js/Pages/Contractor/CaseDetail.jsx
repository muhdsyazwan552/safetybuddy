import BackLink from '@/Components/shared/BackLink';
// resources/js/Pages/Contractor/CaseDetail.jsx
// One NC / CC case for the team leader: full detail and the reply box.
import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import Toast from '@/Components/Toast';
import ReloadButton from '@/Components/shared/ReloadButton';
import CaseCard from '@/Components/shared/CaseCard';
import ReviewProgress from '@/Components/shared/ReviewProgress';
import { ReplyBox } from './Components/CasesPanel';

export default function CaseDetail({ company, item, public_token, leader_key }) {
    const kind = item.type === 'nc' ? 'Non-conformance' : 'Client complaint';
    const inspectionHref = `/subcon/${public_token}/cases/${item.type}/${item.id}/inspection?${new URLSearchParams({ leader_key })}`;

    return (
        <>
            <Head title={`${kind} #${item.id}`} />
            <Toast />
            <div className="min-h-screen bg-gray-100 pb-16">
                <header className="sticky top-0 z-40 bg-ink-900 text-white shadow-md">
                    <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
                        <BackLink href={`/subcon/${public_token}/leader/${leader_key}`} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10" aria-label="Back">
                            <ArrowLeft className="h-5 w-5" />
                        </BackLink>
                        <div className="min-w-0 flex-1 leading-tight">
                            <p className="truncate text-[15px] font-extrabold">{item.series_code || `${kind} #${item.id}`}</p>
                            <p className="truncate text-[11px] font-semibold text-brand-400">{company.name}{company.code ? ` · ${company.code}` : ''}</p>
                        </div>
                        <ReloadButton confirm />
                    </div>
                </header>

                <main className="mx-auto max-w-3xl space-y-4 px-4 py-4">
                    <ReviewProgress kind="case" record={item} />
                    <CaseCard item={item}>
                        <Link href={inspectionHref} className="text-sm font-bold text-brand-800 hover:underline">
                            View linked inspection
                        </Link>
                    </CaseCard>
                    <ReplyBox item={item} publicToken={public_token} leaderKey={leader_key} />
                </main>
            </div>
        </>
    );
}

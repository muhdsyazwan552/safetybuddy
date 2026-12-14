<?php

namespace App\Support;

use App\Models\Incident;
use App\Models\SubconStaff;

/**
 * What is waiting for a Supervisor or Manager of one company. The review portal's red badges and the
 * daily summary emails both count from here, so they always show the same numbers.
 */
final class ReviewQueue
{
    /** Inspections and toolbox talks to verify (and, for a Manager, to approve once verified). */
    public static function visits(int $companyId, bool $isManager): int
    {
        $visits = VisitFeed::collect($companyId);

        return $visits->where('status', 'pending_verification')->count() + ($isManager ? $visits->where('status', 'verified')->count() : 0);
    }

    /** NC / CC cases the contractor has answered and nobody has closed or returned yet. */
    public static function cases(int $companyId): int
    {
        return CaseFeed::collect(fn ($q) => $q->whereHas('inspection', fn ($i) => $i->where('company_id', $companyId)))
            ->where('state', 'responded')->count();
    }

    /** The Supervisor reviews new incidents; the Manager approves the reviewed ones. */
    public static function incidents(int $companyId, bool $isManager): int
    {
        return Incident::where('company_id', $companyId)->get(['status'])
            ->filter(fn ($i) => strtolower((string) ($i->status ?: 'open')) === ($isManager ? 'inprogress' : 'open'))
            ->count();
    }

    /** Contractor workers still waiting for this role's approval. */
    public static function contractorStaff(int $companyId, bool $isManager): int
    {
        return SubconStaff::where('status', 'pending')->where('is_safetypassport', true)
            ->whereNull($isManager ? 'manager_approved_at' : 'supervisor_approved_at')
            ->whereHas('subconCompany', fn ($q) => $q->where('company_id', $companyId))->count();
    }
}

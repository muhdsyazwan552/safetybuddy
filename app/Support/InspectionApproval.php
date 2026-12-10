<?php

namespace App\Support;

use App\Models\Inspection;
use Illuminate\Support\Carbon;

final class InspectionApproval
{
    /** The caller holds the inspection lock and commits the update together with its transaction. */
    public static function approve(Inspection $inspection, ?int $staffId, Carbon $approvedAt): void
    {
        $inspection->update([
            'status' => Inspection::STATUS_APPROVED,
            'approved_by' => $staffId,
            'approved_at' => $approvedAt,
        ]);
    }
}

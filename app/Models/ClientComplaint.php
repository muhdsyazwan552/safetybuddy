<?php

namespace App\Models;

use App\Models\Concerns\HasSeriesCode;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ClientComplaint extends Model
{
    use HasFactory, HasSeriesCode;

    public static function seriesType(): string
    {
        return 'cc';
    }

    protected $table = 'client_complaints';

    /** A signed-in company only ever sees its own rows. */
    protected static function booted(): void
    {
        static::addGlobalScope(new \App\Models\Scopes\TenantScope('inspection'));
        static::saving(fn ($model) => \App\Models\Scopes\TenantScope::guardWrite($model));

        // a new case is emailed to the contractor's leader, who answers it
        static::created(fn ($case) => \App\Support\SystemEmails::caseIssued(static::seriesType(), $case));
    }

    protected $fillable = [
        'inspection_id', // FK to inspections table
        'status', // open, close
        'date_open',
        'date_close',
        'review_by', // FK to staff
        'comment',
        'subcon_response',
        'response_photo',
        'response_photos',
        'responded_at',
        'responded_by',
        'return_reason',
    ];

    protected $casts = [
        'date_open' => 'date',
        'date_close' => 'date',
        'responded_at' => 'datetime',
        'response_photos' => 'array',
    ];

    public function inspection()
    {
        return $this->belongsTo(Inspection::class, 'inspection_id');
    }
}

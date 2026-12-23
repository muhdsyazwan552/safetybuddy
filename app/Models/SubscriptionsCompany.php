<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SubscriptionsCompany extends Model
{
    use HasFactory;

    protected $table = 'subscriptions_company';

    protected $fillable = [
        'company_id', // FK to companies table
        'module_id', // FK to modules table
        'subscription_plan_id',
        'start_date',
        'end_date',
        'status', // active, expired, cancelled
        'type', // new, renew
        'serial_no',
        'code',
        'is_trial',
        'trial_phone',
        'trial_ends_at',
    ];

    protected $casts = [
        'start_date' => 'date',
        'end_date' => 'date',
        'is_trial' => 'boolean',
        'trial_ends_at' => 'datetime',
    ];

    /** A free trial closes at an exact time, which can be before its end date is over. */
    public function trialOver(): bool
    {
        return $this->is_trial && $this->trial_ends_at !== null && $this->trial_ends_at->lte(now());
    }

    public function company()
    {
        return $this->belongsTo(Company::class, 'company_id');
    }

    public function module()
    {
        return $this->belongsTo(Module::class, 'module_id');
    }

    public function plan()
    {
        return $this->belongsTo(SubscriptionPlan::class, 'subscription_plan_id');
    }

}

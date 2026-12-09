<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** An email a Training Provider sent to one of its companies: the payment guide or the receipt. */
class ProviderEmail extends Model
{
    public const METHODS = ['Bank transfer', 'Online payment', 'Cash', 'Cheque'];

    protected $fillable = [
        'provider_company_id', 'company_id', 'subscription_id', 'type', 'receipt_no',
        'amount', 'payment_date', 'payment_method', 'note', 'sent_to', 'sent_by',
    ];

    protected $casts = ['amount' => 'float', 'payment_date' => 'date'];

    /** Ids of companies whose running package has no receipt yet. Sending it is required after activation. */
    public static function companiesNeedingReceipt(int $providerId): array
    {
        $running = SubscriptionsCompany::whereIn('company_id', Company::where('training_provider_company_id', $providerId)->select('id'))
            ->where('is_trial', false)->whereHas('module', fn ($module) => $module->where('code', 'SB360-WSIS'))
            ->where('status', 'active')->whereDate('end_date', '>=', today())
            ->orderByDesc('end_date')->get(['id', 'company_id', 'end_date'])
            ->unique('company_id');

        $receipted = self::where('provider_company_id', $providerId)->where('type', 'receipt')
            ->whereIn('subscription_id', $running->pluck('id'))->pluck('subscription_id')->all();

        return $running->reject(fn ($subscription) => in_array($subscription->id, $receipted))->pluck('company_id')->values()->all();
    }
}

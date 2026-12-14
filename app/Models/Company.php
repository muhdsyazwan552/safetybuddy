<?php

namespace App\Models;

use App\Support\UploadedAssets;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Company extends Model
{
    use HasFactory;

    protected $table = 'company';

    /** Every company gets a random uuid once; it is the public identifier, so ids cannot be guessed or counted. */
    protected static function booted(): void
    {
        static::creating(function (self $company) {
            $company->uuid ??= (string) \Illuminate\Support\Str::uuid();
        });
    }

    protected $fillable = [
        'uuid',
        'name',
        'code',
        'reference_code',
        'registration_no',
        'email',
        'address',
        'city',
        'postcode',
        'state',
        'latitude',
        'longitude',
        'contact',
        'whatsapp',
        'bank_name',
        'bank_account_no',
        'bank_account_name',
        'email_note',
        'payment_qr_path',
        'logo_path',
        'status',
        'account_type_id',
        'training_provider_company_id',
        'provider_linked_at',
    ];

    // shown only to the provider itself and inside the emails it sends
    protected $hidden = ['bank_name', 'bank_account_no', 'bank_account_name', 'email_note', 'payment_qr_path'];

    /** The company admin may rename the company this many times after registering; after that the name is permanent. */
    public const NAME_CHANGE_LIMIT = 2;

    protected $casts = [
        'provider_linked_at' => 'datetime',
        'name_changes' => 'integer',
        'contact' => \App\Casts\MalaysianPhone::class,
        'whatsapp' => \App\Casts\MalaysianPhone::class,
    ];

    public function getPaymentQrUrlAttribute(): ?string
    {
        return UploadedAssets::url($this->payment_qr_path);
    }

    public function getLogoUrlAttribute(): ?string
    {
        return UploadedAssets::url($this->logo_path);
    }

    /** Issue the Training Provider reference code once (called when payment is confirmed). */
    public function ensureReferenceCode(): string
    {
        if ($this->reference_code) {
            return $this->reference_code;
        }

        // series follows the provider's company code, e.g. SBT-4K9Q-2MXH-7WRD
        $prefix = $this->code ?: \App\Support\SeriesCodes::prefix($this->name);
        $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        do {
            $groups = [];
            for ($group = 0; $group < 3; $group++) {
                $chunk = '';
                for ($i = 0; $i < 4; $i++) {
                    $chunk .= $alphabet[random_int(0, strlen($alphabet) - 1)];
                }
                $groups[] = $chunk;
            }
            $code = $prefix.'-'.implode('-', $groups);
        } while (self::where('reference_code', $code)->exists());

        $this->forceFill(['reference_code' => $code])->save();

        return $code;
    }

    public function nameChangesLeft(): int
    {
        return max(0, self::NAME_CHANGE_LIMIT - (int) $this->name_changes);
    }

    /** Training Providers on an active Training Provider package: the ones the public may find and register under. */
    public function scopeVerifiedProvider($query)
    {
        return $query->where('account_type_id', AccountType::TRAINING_PROVIDER)
            ->whereHas('subscriptions', fn ($q) => $q
                ->where('status', 'active')
                ->whereDate('start_date', '<=', today())
                ->whereDate('end_date', '>=', today())
                ->whereHas('plan', fn ($plan) => $plan->where('audience', 'training_provider')));
    }

    /** Registered companies that never had a Safety Buddy package: they still wait for an activation code. */
    public function scopeAwaitingCode($query)
    {
        return $query->whereDoesntHave('subscriptions', self::safetyPackage());
    }

    /** Companies that had a Safety Buddy package at least once, whether it is still running or not. */
    public function scopeActivated($query)
    {
        return $query->whereHas('subscriptions', self::safetyPackage());
    }

    private static function safetyPackage(): \Closure
    {
        return fn ($q) => $q->where('is_trial', false)->whereHas('module', fn ($module) => $module->where('code', 'SB360-WSIS'));
    }

    public function accountType()
    {
        return $this->belongsTo(AccountType::class, 'account_type_id');
    }

    public function trainingProvider()
    {
        return $this->belongsTo(self::class, 'training_provider_company_id');
    }

    public function trainees()
    {
        return $this->hasMany(self::class, 'training_provider_company_id');
    }

    /**
     * Get the users associated with the role.
     */
    public function subscriptions()
    {
        return $this->hasMany(SubscriptionsCompany::class, 'company_id');
    }

    public function users()
    {
        return $this->hasOne(User::class);
    }
}

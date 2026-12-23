<?php

namespace App\Support;

use App\Enums\UserRole;
use App\Models\AccountType;
use App\Models\Company;
use App\Models\Module;
use App\Models\SubscriptionPlan;
use App\Models\SubscriptionPlanRequest;
use App\Models\SubscriptionsCompany;
use App\Models\TrainingProviderApplication;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * One day of the Starter package, once per company and per phone number, without payment.
 * It gives access like any package, but it is not a purchase: a company can buy one while the trial runs.
 */
class FreeTrial
{
    /** Full days of 24 hours, counted from the moment it starts. */
    public const DAYS = 1;

    public const PLAN_CODE = 'STARTER';

    /** Times are shown as the customer sees them; the application clock is UTC, 8 hours behind. */
    private const TIMEZONE = 'Asia/Kuala_Lumpur';

    /** The company's trial, running or over. */
    public static function of(int $companyId): ?SubscriptionsCompany
    {
        return SubscriptionsCompany::where('company_id', $companyId)->where('is_trial', true)->latest('id')->first();
    }

    public static function running(int $companyId): ?SubscriptionsCompany
    {
        return SubscriptionsCompany::where('company_id', $companyId)->where('is_trial', true)->where('status', 'active')
            ->whereDate('start_date', '<=', today())->whereDate('end_date', '>=', today())
            ->latest('id')->get()->first(fn (SubscriptionsCompany $trial) => ! $trial->trialOver());
    }

    /** "5 hours", or "2 days" for a trial counted in whole days. */
    public static function timeLeft(SubscriptionsCompany $trial): string
    {
        if ($trial->trial_ends_at) {
            $hours = (int) floor(now()->diffInMinutes($trial->trial_ends_at) / 60);

            if ($hours >= 24) {
                $days = intdiv($hours, 24);

                return $days.' '.($days === 1 ? 'day' : 'days');
            }

            return $hours < 1 ? 'less than 1 hour' : $hours.' '.($hours === 1 ? 'hour' : 'hours');
        }
        // the last day shows 1; access closes on the application clock, so the morning after still counts as the last day
        $today = Carbon::parse(now(self::TIMEZONE)->toDateString());
        $days = max(1, (int) $today->diffInDays($trial->end_date, false) + 1);

        return $days.' '.($days === 1 ? 'day' : 'days');
    }

    /** When it ends, in Malaysia time: "24 Dec 2026, 10:05 AM". */
    public static function endsLabel(SubscriptionsCompany $trial): string
    {
        return $trial->trial_ends_at
            ? $trial->trial_ends_at->copy()->setTimezone(self::TIMEZONE)->format('j M Y, g:i A')
            : $trial->end_date->format('j M Y');
    }

    public static function endsToday(SubscriptionsCompany $trial): bool
    {
        $lastDay = $trial->trial_ends_at?->copy()->setTimezone(self::TIMEZONE) ?? $trial->end_date;

        return $lastDay->toDateString() === now(self::TIMEZONE)->toDateString();
    }

    /** A trial moved to another date runs to the end of that day in Malaysia. */
    public static function endOfDay(string $date): Carbon
    {
        return Carbon::parse($date, self::TIMEZONE)->endOfDay()->utc();
    }

    /** Only a company that never had a package. Training Providers and their companies use other ways in. */
    public static function eligible(?Company $company): bool
    {
        return $company !== null
            && (int) $company->account_type_id !== AccountType::TRAINING_PROVIDER
            && ! $company->training_provider_company_id
            && ! SubscriptionsCompany::where('company_id', $company->id)
                ->whereHas('module', fn ($module) => $module->where('code', 'SB360-WSIS'))->exists()
            && ! SubscriptionPlanRequest::where('company_id', $company->id)->where('status', 'approved')->exists()
            && ! TrainingProviderApplication::where('company_id', $company->id)->whereIn('status', ['pending', 'approved'])->exists()
            && SubscriptionPlan::where('code', self::PLAN_CODE)->where('is_active', true)->exists();
    }

    public static function start(Company $company): SubscriptionsCompany
    {
        return DB::transaction(function () use ($company) {
            // locked so that two clicks cannot start two trials
            $company = Company::whereKey($company->id)->lockForUpdate()->firstOrFail();
            if (! self::eligible($company)) {
                throw ValidationException::withMessages(['trial' => 'The free trial is only for a company that has never had a package.']);
            }

            // a new account with a new email is easy to make; a new phone number is not
            $phones = self::phonesOf($company);
            if ($phones && SubscriptionsCompany::whereIn('trial_phone', $phones)->where('company_id', '!=', $company->id)->exists()) {
                throw ValidationException::withMessages(['trial' => 'This phone number has already used the free trial. Choose a package, or contact us at 016-8865619.']);
            }

            $endsAt = now()->addDays(self::DAYS);

            return SeriesCodes::createSubscription((int) $company->id, [
                'module_id' => Module::where('code', 'SB360-WSIS')->firstOrFail()->id,
                'subscription_plan_id' => SubscriptionPlan::where('code', self::PLAN_CODE)->firstOrFail()->id,
                'start_date' => today(),
                // the date in Malaysia is never before the application's, so the date checks stay open until trial_ends_at
                'end_date' => $endsAt->copy()->setTimezone(self::TIMEZONE)->toDateString(),
                'trial_ends_at' => $endsAt,
                'status' => 'active',
                'type' => 'new',
                'is_trial' => true,
                // kept here, so editing the profile later does not free the number
                'trial_phone' => $phones[0] ?? null,
            ]);
        });
    }

    /** "+60 12-345 6789", "012 345 6789" and "60123456789" are the same number. */
    public static function normalisePhone(?string $phone): string
    {
        return Phone::localDigits($phone) ?? preg_replace('/\D/', '', (string) $phone);
    }

    /** The company's number and its admin's: both come from the registration form. */
    private static function phonesOf(Company $company): array
    {
        return User::where('company_id', $company->id)->where('role_id', UserRole::CompanyAdmin->value)->pluck('phone')
            ->prepend($company->contact)
            ->map(fn ($phone) => self::normalisePhone($phone))
            // a dash or a stray digit is not a phone number
            ->filter(fn ($phone) => strlen($phone) >= 8)
            ->unique()->values()->all();
    }

    /** A paid package replaces the trial. */
    public static function end(int $companyId): void
    {
        SubscriptionsCompany::where('company_id', $companyId)->where('is_trial', true)->where('status', 'active')
            ->update(['status' => 'expired']);
    }
}

<?php

namespace App\Support;

use App\Enums\UserRole;
use App\Models\AccountType;
use App\Models\Company;
use App\Models\Incident;
use App\Models\PackageActivationCode;
use App\Models\SubconCompany;
use App\Models\SubscriptionsCompany;
use App\Models\TrainingProviderApplication;
use App\Models\User;

/**
 * What each system email says and who receives it. Controllers and models call one method per event;
 * the daily emails (expiry, trial, review summaries) are sent by the emails:daily command.
 */
final class SystemEmails
{
    // ------------------------------------------------------------------ welcome

    /** Sent once, when a newly registered company admin confirms their email address. */
    public static function companyVerified(User $user): void
    {
        $company = $user->company;
        if (! $company) {
            return;
        }

        $provider = $company->training_provider_company_id ? Company::find($company->training_provider_company_id) : null;

        if ($provider) {
            SystemMail::send($user->email, 'Welcome to Safety Buddy - training with '.$provider->name, 'welcome-under-provider', [
                'name' => $user->name,
                'companyName' => $company->name,
                'providerName' => $provider->name,
                'providerContact' => self::clean($provider->contact),
                'providerEmail' => self::clean($provider->email),
                'loginUrl' => SystemMail::loginUrl(),
            ]);
            self::providerNewTrainee($company, $provider, 'Your registration link');

            return;
        }

        SystemMail::send($user->email, 'Welcome to Safety Buddy', 'welcome-company-admin', [
            'name' => $user->name,
            'companyName' => $company->name,
            'trialDays' => FreeTrial::DAYS,
            'loginUrl' => SystemMail::loginUrl(),
            'plansUrl' => SystemMail::url('/plans'),
        ]);
    }

    /** Sent when a Training Provider's payment is confirmed and its dashboard opens. */
    public static function trainingProviderActive(Company $provider, SubscriptionsCompany $subscription, ?User $user): void
    {
        if (! $user) {
            return;
        }

        $application = TrainingProviderApplication::where('company_id', $provider->id)->where('status', 'approved')->latest('id')->first();

        SystemMail::send($user->email, 'Welcome, Training Provider - your dashboard is open', 'welcome-training-provider', [
            'name' => $user->name,
            'email' => $user->email,
            'companyName' => $provider->name,
            'registrationNo' => $provider->registration_no ?: $application?->registration_no,
            'validUntil' => $subscription->end_date ? \Illuminate\Support\Carbon::parse($subscription->end_date)->format('d M Y') : null,
            'referenceCode' => $provider->ensureReferenceCode(),
            'registerUrl' => $provider->uuid ? SystemMail::url(route('admin.register', ['provider' => $provider->uuid], false)) : null,
            'dashboardUrl' => SystemMail::url('/dashboard'),
        ]);
    }

    /** Sent when a company admin registers a Manager, Supervisor or Inspector. Returns whether it was sent. */
    public static function staffWelcome(string $name, string $email, string $password, int $roleId, ?string $roleName, ?string $companyName): bool
    {
        return SystemMail::sendNow($email, 'Welcome to Safety Buddy - your login details', 'welcome-staff', [
            'name' => $name,
            'email' => $email,
            'password' => $password,
            'roleId' => $roleId,
            'roleName' => $roleName,
            'companyName' => $companyName,
            'loginUrl' => SystemMail::loginUrl(),
        ]);
    }

    /** Sent to a contractor company when it is registered, with its leader page and staff registration links. */
    public static function contractorWelcome(SubconCompany $contractor): void
    {
        $owner = Company::find($contractor->company_id);

        SystemMail::send($contractor->email, 'Welcome to Safety Buddy - '.($owner?->name ?? 'your contractor links'), 'welcome-contractor', [
            'contractorName' => $contractor->name,
            'contractorCode' => $contractor->code,
            'contractorEmail' => $contractor->email,
            'contractorContact' => self::clean($contractor->contact),
            'mainCompanyName' => $owner?->name ?? 'Your client',
            'mainCompanyContact' => self::clean($owner?->contact),
            'leaderUrl' => SystemMail::url(route('subcon.public.leader', ['token' => $contractor->public_token, 'key' => $contractor->leaderKey()], false)),
            'staffUrl' => SystemMail::url(route('subcon.public.staff', ['token' => $contractor->public_token], false)),
        ]);
    }

    // ------------------------------------------------------------------ account and orders

    public static function orderPlaced(User $user, string $orderNo, string $item, float|int|string $amount, string $orderPath, ?int $quantity = null): void
    {
        SystemMail::send($user->email, "Order {$orderNo} received - waiting for payment", 'order-placed', [
            'name' => $user->name,
            'orderNo' => $orderNo,
            'item' => $item,
            'quantity' => $quantity && $quantity > 1 ? (string) $quantity : null,
            'amount' => SystemMail::money($amount),
            'orderedAt' => now()->format('d M Y, g:i A'),
            'orderUrl' => SystemMail::url($orderPath),
        ]);
    }

    public static function passwordChanged(User $user, ?string $userAgent): void
    {
        SystemMail::send($user->email, 'Your Safety Buddy password was changed', 'password-changed', [
            'name' => $user->name,
            'email' => $user->email,
            'changedAt' => now()->format('d M Y, g:i A'),
            'method' => 'Changed in Settings',
            'device' => self::device($userAgent),
            'forgotUrl' => SystemMail::url('/forgot-password'),
        ]);
    }

    // ------------------------------------------------------------------ Training Provider

    public static function providerApplicationReceived(TrainingProviderApplication $application, User $user): void
    {
        SystemMail::send($user->email, 'Training Provider application received', 'provider-application-received', [
            'name' => $user->name,
            'companyName' => $application->company_name,
            'registrationNo' => $application->registration_no,
            'ownerName' => $application->owner_name,
            'submittedAt' => now()->format('d M Y'),
            'statusUrl' => SystemMail::url('/plans'),
        ]);
    }

    /** Tells a Training Provider that a company is now linked to it (registration link or reference code). */
    public static function providerNewTrainee(Company $trainee, Company $provider, string $joinedVia): void
    {
        $admin = User::where('company_id', $trainee->id)->where('role_id', UserRole::CompanyAdmin->value)->first();

        foreach (SystemMail::companyAdmins((int) $provider->id) as $recipient) {
            SystemMail::send($recipient->email, 'New trainee: '.$trainee->name, 'provider-new-trainee', [
                'name' => $recipient->name,
                'providerName' => $provider->name,
                'traineeName' => $trainee->name,
                'traineeCode' => $trainee->code,
                'contactName' => $admin?->name,
                'traineeEmail' => $trainee->email ?: $admin?->email,
                'traineePhone' => self::clean($trainee->contact),
                'joinedVia' => $joinedVia,
                'joinedAt' => now()->format('d M Y'),
                'traineeUrl' => SystemMail::url('/training-provider/trainees/'.$trainee->id),
            ]);
        }
    }

    public static function activationCodeRedeemed(PackageActivationCode $code, Company $trainee, SubscriptionsCompany $subscription): void
    {
        $provider = Company::find($code->provider_company_id);
        if (! $provider) {
            return;
        }
        $codesLeft = PackageActivationCode::where('provider_company_id', $provider->id)->where('status', 'available')->count();

        foreach (SystemMail::companyAdmins((int) $provider->id) as $recipient) {
            SystemMail::send($recipient->email, 'Activation code used by '.$trainee->name, 'provider-code-redeemed', [
                'name' => $recipient->name,
                'providerName' => $provider->name,
                'traineeName' => $trainee->name,
                'code' => $code->code,
                'packageName' => $code->plan?->name ?? 'Safety Buddy package',
                'startDate' => \Illuminate\Support\Carbon::parse($subscription->start_date)->format('d M Y'),
                'endDate' => \Illuminate\Support\Carbon::parse($subscription->end_date)->format('d M Y'),
                'codesLeft' => $codesLeft,
                'traineeUrl' => SystemMail::url('/training-provider/trainees/'.$trainee->id),
            ]);
        }
    }

    // ------------------------------------------------------------------ safety workflow

    /** A new NC / CC: the contractor's leader is asked to respond. Called when the case row is created. */
    public static function caseIssued(string $type, $case): void
    {
        SystemMail::afterCommit(function () use ($type, $case) {
            $case = $case->fresh(['inspection.project', 'inspection.subconCompany', 'inspection.inspector']);
            $inspection = $case?->inspection;
            $contractor = $inspection?->subconCompany;
            if (! $contractor || ! $contractor->email || ! $contractor->public_token) {
                return;
            }
            $owner = Company::find($inspection->company_id);
            $leaderLink = route('subcon.public.case.show', ['token' => $contractor->public_token, 'type' => $type, 'id' => $case->id], false)
                .'?leader_key='.$contractor->leaderKey();

            SystemMail::send($contractor->email, 'New '.strtoupper($type).' '.self::caseNo($type, $case).' - action needed', 'case-issued', [
                'contractorName' => $contractor->name,
                'mainCompanyName' => $owner?->name ?? 'Your client',
                'caseType' => strtoupper($type),
                'caseNo' => self::caseNo($type, $case),
                'projectName' => $inspection->project?->name ?? '-',
                'location' => $inspection->location,
                'issuedAt' => self::date($case->date_open ?? $case->created_at),
                'issuedBy' => $inspection->inspector?->name ? $inspection->inspector->name.' (Inspector)' : null,
                'dueDate' => null,
                'finding' => $inspection->description ?: 'See the case for details.',
                'caseUrl' => SystemMail::url($leaderLink),
            ]);
        });
    }

    /** The contractor answered an NC / CC: the Supervisors (or, without one, the Managers) review it. */
    public static function caseResponded(string $type, $case): void
    {
        SystemMail::afterCommit(function () use ($type, $case) {
            $case = $case->fresh(['inspection.project', 'inspection.subconCompany']);
            $inspection = $case?->inspection;
            if (! $inspection) {
                return;
            }
            $recipients = SystemMail::usersWithRole((int) $inspection->company_id, [UserRole::Supervisor->value]);
            if ($recipients->isEmpty()) {
                $recipients = SystemMail::usersWithRole((int) $inspection->company_id, [UserRole::Manager->value]);
            }
            $contractorName = $inspection->subconCompany?->name ?? 'The contractor';

            foreach ($recipients as $recipient) {
                SystemMail::send($recipient->email, $contractorName.' responded to '.self::caseNo($type, $case), 'case-responded', [
                    'name' => $recipient->name,
                    'contractorName' => $contractorName,
                    'caseType' => strtoupper($type),
                    'caseNo' => self::caseNo($type, $case),
                    'projectName' => $inspection->project?->name ?? '-',
                    'issuedAt' => self::date($case->date_open ?? $case->created_at),
                    'respondedAt' => $case->responded_at ? \Illuminate\Support\Carbon::parse($case->responded_at)->format('d M Y, g:i A') : now()->format('d M Y, g:i A'),
                    'photoCount' => count($case->response_photos ?? []),
                    'finding' => $inspection->description ?: '-',
                    'response' => (string) $case->subcon_response,
                    'caseUrl' => SystemMail::url("/review/cases/{$type}/{$case->id}"),
                ]);
            }
        });
    }

    public static function incidentReported(Incident $incident): void
    {
        SystemMail::afterCommit(function () use ($incident) {
            $incident = $incident->fresh(['project', 'subcontractor', 'incidentType', 'injuryType', 'reportedBy']);
            if (! $incident) {
                return;
            }
            $company = Company::find($incident->company_id);
            $type = $incident->incidentType?->name ?? 'Incident';
            $project = $incident->project?->name ?? '-';
            $lti = (int) $incident->lti_worker_count > 0
                ? $incident->lti_worker_count.' '.((int) $incident->lti_worker_count === 1 ? 'worker' : 'workers').((int) $incident->lti_days_lost > 0 ? ', '.$incident->lti_days_lost.' days lost' : '')
                : null;

            foreach (SystemMail::reviewers((int) $incident->company_id) as $recipient) {
                SystemMail::send($recipient->email, "Incident reported: {$type} at {$project}", 'incident-reported', [
                    'name' => $recipient->name,
                    'companyName' => $company?->name ?? '',
                    'incidentType' => $type,
                    'injury' => $incident->injuryType?->name,
                    'occurredAt' => $incident->incident_date ? \Illuminate\Support\Carbon::parse($incident->incident_date)->format('d M Y, g:i A') : '-',
                    'projectName' => $project,
                    'location' => $incident->location,
                    'contractorName' => $incident->subcontractor?->name,
                    'reportedBy' => $incident->reportedBy?->name ?? '-',
                    'lti' => $lti,
                    'description' => (string) $incident->incident_description,
                    'immediateAction' => $incident->immediate_action,
                    'incidentUrl' => SystemMail::url('/review/incidents/'.$incident->id),
                ]);
            }
        });
    }

    // ------------------------------------------------------------------ helpers

    /** The case's series code (e.g. NC-0128), or the type and id when it has none. */
    public static function caseNo(string $type, $case): string
    {
        return $case->code ?: strtoupper($type).'-'.$case->id;
    }

    private static function date($value): string
    {
        return $value ? \Illuminate\Support\Carbon::parse($value)->format('d M Y') : '-';
    }

    /** Contact fields are sometimes filled with "-": treat that as empty. */
    private static function clean(?string $value): ?string
    {
        $value = trim((string) $value);

        return in_array($value, ['', '-'], true) ? null : $value;
    }

    /** "Chrome on Windows" from a user agent, or null when it cannot tell. */
    public static function device(?string $userAgent): ?string
    {
        if (! $userAgent) {
            return null;
        }
        $browser = match (true) {
            str_contains($userAgent, 'Edg/') => 'Edge',
            str_contains($userAgent, 'OPR/') => 'Opera',
            str_contains($userAgent, 'Chrome/') => 'Chrome',
            str_contains($userAgent, 'Firefox/') => 'Firefox',
            str_contains($userAgent, 'Safari/') => 'Safari',
            default => null,
        };
        $os = match (true) {
            str_contains($userAgent, 'Android') => 'Android',
            str_contains($userAgent, 'iPhone'), str_contains($userAgent, 'iPad') => 'iPhone / iPad',
            str_contains($userAgent, 'Windows') => 'Windows',
            str_contains($userAgent, 'Mac OS') => 'Mac',
            str_contains($userAgent, 'Linux') => 'Linux',
            default => null,
        };

        return $browser && $os ? "{$browser} on {$os}" : ($browser ?? $os);
    }
}

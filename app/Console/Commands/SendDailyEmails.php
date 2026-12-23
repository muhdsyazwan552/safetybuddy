<?php

namespace App\Console\Commands;

use App\Enums\UserRole;
use App\Models\Company;
use App\Models\Inspection;
use App\Models\Project;
use App\Models\SubscriptionsCompany;
use App\Models\User;
use App\Support\FreeTrial;
use App\Support\ReviewQueue;
use App\Support\SystemMail;
use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;

/**
 * The once-a-day emails: package expiring (30, 7 and 1 days before) and expired, free trial ending,
 * and the review summaries for Supervisors and Managers. Each email goes out at most once a day.
 */
class SendDailyEmails extends Command
{
    protected $signature = 'emails:daily {--dry-run : List the emails without sending them}';

    protected $description = 'Send the daily reminder and summary emails';

    /** Days before the end date on which the "expires soon" reminder goes out. */
    public const EXPIRY_REMINDER_DAYS = [30, 7, 1];

    private int $sent = 0;

    public function handle(): int
    {
        $this->expiringPackages();
        $this->expiredPackages();
        $this->endingTrials();
        $this->reviewSummaries();

        $this->info(($this->option('dry-run') ? 'Would send ' : 'Sent ').$this->sent.' email(s).');

        return self::SUCCESS;
    }

    private function expiringPackages(): void
    {
        foreach (self::EXPIRY_REMINDER_DAYS as $days) {
            $subscriptions = $this->safetyPackages()->where('is_trial', false)->where('status', 'active')
                ->whereDate('end_date', today()->addDays($days)->toDateString())->get();

            foreach ($subscriptions as $subscription) {
                if ($this->renewedAfter($subscription)) {
                    continue;
                }
                foreach (SystemMail::companyAdmins((int) $subscription->company_id) as $admin) {
                    $this->mail("expiring:{$subscription->id}:{$days}:{$admin->id}", $admin->email,
                        'Your Safety Buddy package expires '.($days === 1 ? 'tomorrow' : "in {$days} days"), 'subscription-expiring', [
                            'name' => $admin->name,
                            'companyName' => $subscription->company?->name ?? '',
                            'packageName' => $subscription->plan?->name ?? 'Safety Buddy',
                            'endDate' => Carbon::parse($subscription->end_date)->format('d M Y'),
                            'daysLeft' => $days,
                            'renewUrl' => SystemMail::url('/plans'),
                        ]);
                }
            }
        }
    }

    /** Sent the day after the last day, unless the company has already renewed. */
    private function expiredPackages(): void
    {
        $subscriptions = $this->safetyPackages()->where('is_trial', false)->whereIn('status', ['active', 'expired'])
            ->whereDate('end_date', today()->subDay()->toDateString())->get();

        foreach ($subscriptions as $subscription) {
            if ($this->renewedAfter($subscription)) {
                continue;
            }
            foreach (SystemMail::companyAdmins((int) $subscription->company_id) as $admin) {
                $this->mail("expired:{$subscription->id}:{$admin->id}", $admin->email, 'Your Safety Buddy package has expired', 'subscription-expired', [
                    'name' => $admin->name,
                    'companyName' => $subscription->company?->name ?? '',
                    'packageName' => $subscription->plan?->name ?? 'Safety Buddy',
                    'endDate' => Carbon::parse($subscription->end_date)->format('d M Y'),
                    'renewUrl' => SystemMail::url('/plans'),
                ]);
            }
        }
    }

    /** A 24-hour trial sees one morning run, so everything that ends before the next one is told now. */
    private function endingTrials(): void
    {
        $trials = $this->safetyPackages()->where('is_trial', true)->where('status', 'active')
            ->whereDate('end_date', '>=', today())->whereDate('end_date', '<=', today()->addDay())->get()
            ->filter(fn (SubscriptionsCompany $trial) => $trial->trial_ends_at
                ? $trial->trial_ends_at->isFuture() && $trial->trial_ends_at->lte(now()->addDay())
                : $trial->end_date->isToday());

        foreach ($trials as $trial) {
            $companyId = (int) $trial->company_id;
            $ends = FreeTrial::endsLabel($trial);
            $endsToday = FreeTrial::endsToday($trial);
            $usage = array_filter([
                'Projects created' => Project::where('company_id', $companyId)->count(),
                'Inspections recorded' => Inspection::where('company_id', $companyId)->count(),
                'Team members added' => User::where('company_id', $companyId)->whereIn('role_id', UserRole::staffIds())->count(),
            ]);

            foreach (SystemMail::companyAdmins($companyId) as $admin) {
                $this->mail("trial:{$trial->id}:{$admin->id}", $admin->email, 'Your free trial ends '.($endsToday ? 'today' : 'on '.$ends), 'trial-ending', [
                    'name' => $admin->name,
                    'companyName' => $trial->company?->name ?? '',
                    'endDate' => $ends,
                    'endsToday' => $endsToday,
                    'plansUrl' => SystemMail::url('/plans'),
                    'usage' => array_map('strval', $usage),
                ]);
            }
        }
    }

    /** Supervisors and Managers: one summary of what waits for them, and one for contractor workers to approve. */
    private function reviewSummaries(): void
    {
        $reviewers = User::whereIn('role_id', UserRole::reviewerIds())->whereNull('deactivated_at')->whereNotNull('company_id')
            ->get()->groupBy('company_id');

        foreach ($reviewers as $companyId => $users) {
            $companyId = (int) $companyId;
            if (! \App\Http\Controllers\SubscriptionPlanController::hasActiveSafety($companyId)) {
                continue;
            }
            $company = Company::find($companyId);
            $queue = [];
            foreach ([false, true] as $isManager) {
                $queue[(int) $isManager] = [
                    'visits' => ReviewQueue::visits($companyId, $isManager),
                    'cases' => ReviewQueue::cases($companyId),
                    'incidents' => ReviewQueue::incidents($companyId, $isManager),
                    'staff' => ReviewQueue::contractorStaff($companyId, $isManager),
                ];
            }

            foreach ($users as $user) {
                $isManager = (int) $user->role_id === UserRole::Manager->value;
                $counts = $queue[(int) $isManager];

                $items = array_values(array_filter([
                    ['label' => 'Inspections and toolbox talks', 'count' => $counts['visits'], 'url' => SystemMail::url('/review/visits')],
                    ['label' => 'NC / CC responses', 'count' => $counts['cases'], 'url' => SystemMail::url('/review/cases')],
                    ['label' => 'Incidents', 'count' => $counts['incidents'], 'url' => SystemMail::url('/review/incidents')],
                ], fn ($item) => $item['count'] > 0));
                $total = array_sum(array_column($items, 'count'));

                if ($total > 0) {
                    $action = $isManager ? 'approve' : 'verify';
                    $this->mail("digest:{$user->id}", $user->email,
                        $total.' '.($total === 1 ? 'item is' : 'items are').' waiting for your '.($isManager ? 'approval' : 'verification'), 'review-digest', [
                            'name' => $user->name,
                            'companyName' => $company?->name ?? '',
                            'roleName' => $isManager ? 'Manager' : 'Supervisor',
                            'action' => $action,
                            'total' => $total,
                            'items' => $items,
                            'overdue' => null,
                            'reviewUrl' => SystemMail::url('/review/dashboard'),
                        ]);
                }

                if ($counts['staff'] > 0) {
                    $this->mail("staff:{$user->id}", $user->email,
                        $counts['staff'].' contractor '.($counts['staff'] === 1 ? 'worker' : 'workers').' waiting for approval', 'contractor-staff-pending', [
                            'name' => $user->name,
                            'total' => $counts['staff'],
                            'reviewUrl' => SystemMail::url('/review/staff-approval'),
                        ]);
                }
            }
        }
    }

    // ------------------------------------------------------------------ helpers

    private function safetyPackages()
    {
        return SubscriptionsCompany::with(['company:id,name', 'plan:id,name'])
            ->whereHas('module', fn ($query) => $query->where('code', 'SB360-WSIS'));
    }

    /** A paid package that runs on after this one (a renewal already bought). */
    private function renewedAfter(SubscriptionsCompany $subscription): bool
    {
        return SubscriptionsCompany::where('company_id', $subscription->company_id)->where('id', '!=', $subscription->id)
            ->where('is_trial', false)->where('status', 'active')
            ->whereDate('end_date', '>', Carbon::parse($subscription->end_date)->toDateString())
            ->whereHas('module', fn ($query) => $query->where('code', 'SB360-WSIS'))
            ->exists();
    }

    /** Send once per key per day, so running the command twice does not send twice. */
    private function mail(string $key, ?string $to, string $subject, string $template, array $data): void
    {
        if (! $to) {
            return;
        }
        if ($this->option('dry-run')) {
            $this->line("{$template} -> {$to}: {$subject}");
            $this->sent++;

            return;
        }
        if (! Cache::add('emails:daily:'.today()->toDateString().':'.$key, true, now()->addDays(2))) {
            return;
        }
        SystemMail::send($to, $subject, $template, $data);
        $this->sent++;
    }
}

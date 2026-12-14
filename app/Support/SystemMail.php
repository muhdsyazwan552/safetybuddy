<?php

namespace App\Support;

use App\Enums\UserRole;
use App\Mail\TemplateMail;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

/**
 * Sends the system emails. A mail failure is logged and never undoes or blocks the action that caused it,
 * and an email started inside a database transaction goes out only once that transaction is committed.
 */
final class SystemMail
{
    /** The support WhatsApp number printed in the emails. */
    public const SUPPORT_WHATSAPP = '016-8865619';

    public static function send(?string $to, string $subject, string $template, array $data = []): void
    {
        if (! $to || ! filter_var($to, FILTER_VALIDATE_EMAIL)) {
            return;
        }

        DB::afterCommit(function () use ($to, $subject, $template, $data) {
            try {
                Mail::to($to)->send(new TemplateMail($subject, $template, $data));
            } catch (\Throwable $exception) {
                Log::warning('System email failed', ['template' => $template, 'to' => $to, 'error' => $exception->getMessage()]);
            }
        });
    }

    /** Send at once and say whether it worked, for a page that tells the user (call it outside a transaction). */
    public static function sendNow(?string $to, string $subject, string $template, array $data = []): bool
    {
        if (! $to || ! filter_var($to, FILTER_VALIDATE_EMAIL)) {
            return false;
        }
        try {
            Mail::to($to)->send(new TemplateMail($subject, $template, $data));

            return true;
        } catch (\Throwable $exception) {
            Log::warning('System email failed', ['template' => $template, 'to' => $to, 'error' => $exception->getMessage()]);

            return false;
        }
    }

    /** Run $build after the current transaction commits (at once when there is none), so it reads saved data. */
    public static function afterCommit(callable $build): void
    {
        DB::afterCommit(function () use ($build) {
            try {
                $build();
            } catch (\Throwable $exception) {
                Log::warning('System email could not be prepared', ['error' => $exception->getMessage()]);
            }
        });
    }

    /** Active users of a company with one of the given roles. */
    public static function usersWithRole(int $companyId, array $roleIds): Collection
    {
        return User::where('company_id', $companyId)
            ->whereIn('role_id', $roleIds)
            ->whereNull('deactivated_at')
            ->whereNotNull('email')
            ->get();
    }

    public static function companyAdmins(int $companyId): Collection
    {
        return self::usersWithRole($companyId, [UserRole::CompanyAdmin->value]);
    }

    /** Supervisors and Managers: the review portal. */
    public static function reviewers(int $companyId): Collection
    {
        return self::usersWithRole($companyId, UserRole::reviewerIds());
    }

    /** An address on the website (APP_URL), not whatever host the current request came in on. */
    public static function url(string $path = ''): string
    {
        return rtrim((string) config('app.url'), '/').'/'.ltrim($path, '/');
    }

    public static function loginUrl(): string
    {
        return self::url('/login');
    }

    public static function money(float|int|string|null $amount): string
    {
        return 'RM '.number_format((float) $amount, 2);
    }
}

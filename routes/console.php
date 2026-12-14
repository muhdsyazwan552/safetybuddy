<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

use Illuminate\Support\Facades\Schedule;
use App\Console\Commands\CheckSubscriptionExpiry;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Runs every day at midnight to check for expired subscriptions
Schedule::command(CheckSubscriptionExpiry::class)->dailyAt('00:00');

// Every morning at 8:00 (Malaysia time): package expiry and free-trial reminders, and the review summaries
Schedule::command('emails:daily')->dailyAt('08:00')->timezone('Asia/Kuala_Lumpur')->withoutOverlapping();

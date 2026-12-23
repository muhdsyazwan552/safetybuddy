<?php

namespace Tests\Feature;

use App\Mail\TemplateMail;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

/** emails:daily - package expiry, free trial ending, once a day only. */
class DailyEmailsTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        config()->set('database.default', 'sqlite');
        config()->set('database.connections.sqlite.database', ':memory:');
        DB::purge('sqlite');

        Schema::create('company', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->timestamps();
        });
        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email')->nullable();
            $table->string('password')->default('x');
            $table->unsignedBigInteger('company_id')->nullable();
            $table->unsignedInteger('role_id')->nullable();
            $table->timestamp('deactivated_at')->nullable();
            $table->timestamps();
        });
        Schema::create('modules', function (Blueprint $table) {
            $table->id();
            $table->string('code');
        });
        Schema::create('subscription_plans', function (Blueprint $table) {
            $table->id();
            $table->string('name');
        });
        Schema::create('subscriptions_company', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('company_id');
            $table->unsignedBigInteger('module_id');
            $table->unsignedBigInteger('subscription_plan_id')->nullable();
            $table->string('status');
            $table->boolean('is_trial')->default(false);
            $table->dateTime('trial_ends_at')->nullable();
            $table->date('start_date');
            $table->date('end_date');
            $table->timestamps();
        });
        foreach (['projects', 'inspections'] as $name) {
            Schema::create($name, function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('company_id');
                $table->timestamps();
            });
        }

        DB::table('modules')->insert(['id' => 1, 'code' => 'SB360-WSIS']);
        DB::table('subscription_plans')->insert(['id' => 1, 'name' => 'Professional']);
        DB::table('company')->insert(['id' => 1, 'name' => 'Mega Build']);
        DB::table('users')->insert([
            ['id' => 1, 'name' => 'Siti', 'email' => 'siti@example.com', 'company_id' => 1, 'role_id' => 2, 'deactivated_at' => null],
            ['id' => 2, 'name' => 'Gone', 'email' => 'gone@example.com', 'company_id' => 1, 'role_id' => 2, 'deactivated_at' => now()],
        ]);

        Carbon::setTestNow('2026-12-14 00:05:00');
        Mail::fake();
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    private function package(string $end, array $extra = []): void
    {
        DB::table('subscriptions_company')->insert($extra + [
            'company_id' => 1, 'module_id' => 1, 'subscription_plan_id' => 1, 'status' => 'active', 'is_trial' => false,
            'start_date' => '2026-01-01', 'end_date' => $end,
        ]);
    }

    private function sent(string $template): \Illuminate\Support\Collection
    {
        return Mail::sent(TemplateMail::class, fn ($mail) => $mail->template === $template);
    }

    public function test_reminders_go_out_30_7_and_1_days_before_the_end_only(): void
    {
        $this->package('2026-12-21'); // 7 days
        DB::table('company')->insert(['id' => 2, 'name' => 'Other']);
        DB::table('users')->insert(['name' => 'Other admin', 'email' => 'other@example.com', 'company_id' => 2, 'role_id' => 2]);
        $this->package('2026-12-22', ['company_id' => 2]); // 8 days: no reminder

        $this->artisan('emails:daily')->assertSuccessful();

        $mails = $this->sent('subscription-expiring');
        $this->assertCount(1, $mails, 'one active admin, one package on a reminder day');
        $this->assertTrue($mails->first()->hasTo('siti@example.com'));
        $this->assertSame(7, $mails->first()->data['daysLeft']);
        $this->assertSame('21 Dec 2026', $mails->first()->data['endDate']);
        $this->assertSame('Professional', $mails->first()->data['packageName']);
    }

    public function test_no_reminder_when_a_renewal_already_follows(): void
    {
        $this->package('2026-12-21');
        $this->package('2027-12-21', ['start_date' => '2026-12-22']);

        $this->artisan('emails:daily')->assertSuccessful();

        $this->assertCount(0, $this->sent('subscription-expiring'));
    }

    public function test_the_expired_email_goes_out_the_day_after_the_last_day(): void
    {
        $this->package('2026-12-13', ['status' => 'expired']);
        $this->package('2026-12-12', ['status' => 'expired']); // two days ago: already told

        $this->artisan('emails:daily')->assertSuccessful();

        $mails = $this->sent('subscription-expired');
        $this->assertCount(1, $mails);
        $this->assertSame('13 Dec 2026', $mails->first()->data['endDate']);
    }

    public function test_the_trial_ending_email_goes_out_on_the_last_trial_day(): void
    {
        $this->package('2026-12-14', ['is_trial' => true, 'start_date' => '2026-12-12']);
        DB::table('projects')->insert([['company_id' => 1], ['company_id' => 1]]);

        $this->artisan('emails:daily')->assertSuccessful();

        $mails = $this->sent('trial-ending');
        $this->assertCount(1, $mails);
        $this->assertSame(['Projects created' => '2'], $mails->first()->data['usage']);
        $this->assertCount(0, $this->sent('subscription-expiring'), 'a trial gets the trial email, not the package one');
    }

    public function test_a_24_hour_trial_gets_its_ending_email_on_the_one_morning_it_sees(): void
    {
        // now is 14 December, 8:05 in Malaysia; this one started at 3:00 this morning
        $this->package('2026-12-15', ['is_trial' => true, 'start_date' => '2026-12-13', 'trial_ends_at' => '2026-12-14 19:00:00']);

        $this->artisan('emails:daily')->assertSuccessful();
        Carbon::setTestNow('2026-12-15 00:05:00');
        $this->artisan('emails:daily')->assertSuccessful();

        $mails = $this->sent('trial-ending');
        $this->assertCount(1, $mails);
        $this->assertSame('15 Dec 2026, 3:00 AM', $mails->first()->data['endDate']);
        $this->assertFalse($mails->first()->data['endsToday']);
    }

    public function test_a_24_hour_trial_started_yesterday_ends_today(): void
    {
        $this->package('2026-12-14', ['is_trial' => true, 'start_date' => '2026-12-13', 'trial_ends_at' => '2026-12-14 02:00:00']);

        $this->artisan('emails:daily')->assertSuccessful();

        $this->assertTrue($this->sent('trial-ending')->sole()->data['endsToday']);
    }

    public function test_running_twice_on_the_same_day_sends_once(): void
    {
        $this->package('2026-12-15'); // 1 day

        $this->artisan('emails:daily')->assertSuccessful();
        $this->artisan('emails:daily')->assertSuccessful();

        $this->assertCount(1, $this->sent('subscription-expiring'));
    }

    public function test_dry_run_sends_nothing(): void
    {
        $this->package('2026-12-15');

        $this->artisan('emails:daily --dry-run')
            ->expectsOutputToContain('subscription-expiring -> siti@example.com')
            ->assertSuccessful();

        Mail::assertNothingSent();
    }
}

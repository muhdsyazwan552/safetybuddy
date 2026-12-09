<?php

namespace Tests\Feature;

use App\Http\Controllers\SubscriptionPlanController;
use App\Models\AccountType;
use App\Models\Company;
use App\Models\SubscriptionsCompany;
use App\Models\User;
use App\Support\FreeTrial;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class FreeTrialTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        config()->set('database.default', 'sqlite');
        config()->set('database.connections.sqlite.database', ':memory:');
        DB::purge('sqlite');

        Schema::create('company', function (Blueprint $table) {
            $table->id();
            foreach (['name', 'code', 'uuid', 'contact'] as $column) {
                $table->string($column)->nullable();
            }
            $table->unsignedBigInteger('account_type_id')->default(1);
            $table->unsignedBigInteger('training_provider_company_id')->nullable();
            $table->timestamps();
        });
        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email');
            $table->string('password');
            $table->string('phone')->nullable();
            $table->unsignedBigInteger('company_id')->nullable();
            $table->unsignedInteger('role_id')->nullable();
            $table->boolean('email_verification_required')->default(false);
            $table->timestamp('email_verified_at')->nullable();
            $table->timestamp('deactivated_at')->nullable();
            $table->rememberToken();
            $table->timestamps();
        });
        Schema::create('modules', function (Blueprint $table) {
            $table->id();
            $table->string('code');
        });
        Schema::create('subscription_plans', function (Blueprint $table) {
            $table->id();
            $table->string('code');
            $table->boolean('is_active')->default(true);
        });
        Schema::create('subscriptions_company', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('company_id');
            $table->unsignedBigInteger('module_id');
            $table->unsignedBigInteger('subscription_plan_id')->nullable();
            $table->string('status');
            $table->string('type')->nullable();
            $table->unsignedInteger('serial_no')->nullable();
            $table->string('code')->nullable();
            $table->date('start_date');
            $table->date('end_date');
            $table->timestamps();
        });
        (require database_path('migrations/2026_12_09_000001_add_free_trial_to_subscriptions_company.php'))->up();
        (require database_path('migrations/2026_12_09_000002_use_phone_for_free_trial.php'))->up();
        foreach (['subscription_plan_requests', 'training_provider_applications'] as $name) {
            Schema::create($name, function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('company_id');
                $table->string('status');
            });
        }
        Schema::create('series_code_counters', function (Blueprint $table) {
            $table->string('scope')->primary();
            $table->unsignedInteger('next_number');
        });
        DB::table('modules')->insert(['code' => 'SB360-WSIS']);
        DB::table('subscription_plans')->insert(['code' => 'STARTER']);
        $this->withoutMiddleware(\App\Http\Middleware\HandleInertiaRequests::class);
    }

    private function admin(array $company): User
    {
        $company = Company::create($company);

        return User::create(['name' => 'Admin', 'email' => "a{$company->id}@example.com", 'password' => 'secret', 'company_id' => $company->id, 'role_id' => 2]);
    }

    public function test_a_new_company_gets_three_days_once(): void
    {
        $user = $this->admin(['name' => 'New', 'code' => 'NW-1']);
        $this->actingAs($user);
        // 3 in the morning in Malaysia is still the day before on the application clock
        $this->travelTo('2026-12-08 19:00:00');

        $this->post('/plans/trial')->assertRedirect('/dashboard');

        $trial = SubscriptionsCompany::sole();
        $this->assertTrue($trial->is_trial);
        // 9, 10 and 11 December in Malaysia
        $this->assertSame('2026-12-11', $trial->end_date->toDateString());
        $this->assertSame(3, FreeTrial::daysLeft($trial));
        // access opens, but nothing counts as bought
        $this->assertTrue(SubscriptionPlanController::hasActiveSafety($user->company_id));
        $this->assertFalse(SubscriptionPlanController::hasActivePaidSafety($user->company_id));
        $this->assertFalse(SubscriptionPlanController::hasPurchased($user->company_id));

        $this->postJson('/plans/trial', [])->assertJsonValidationErrors('trial');

        // after the third day the access closes and there is no second trial
        $this->travelTo('2026-12-12 09:00:00');
        $this->assertFalse(SubscriptionPlanController::hasActiveSafety($user->company_id));
        $this->postJson('/plans/trial', [])->assertJsonValidationErrors('trial');
        $this->assertSame(1, SubscriptionsCompany::count());
    }

    public function test_the_same_phone_number_cannot_take_another_trial(): void
    {
        $first = $this->admin(['name' => 'First', 'code' => 'F-1', 'contact' => '+60 12-345 6789']);
        $this->actingAs($first)->post('/plans/trial')->assertRedirect('/dashboard');
        // even if the first company changes its number afterwards
        $first->company->update(['contact' => '019-999 9999']);

        $second = $this->admin(['name' => 'Second', 'code' => 'S-1', 'contact' => '012 345 6789']);
        $this->actingAs($second)->postJson('/plans/trial')->assertJsonValidationErrors('trial');

        $other = $this->admin(['name' => 'Other', 'code' => 'O-1', 'contact' => '013-111 2222']);
        $this->actingAs($other)->post('/plans/trial')->assertRedirect('/dashboard');
    }

    public function test_training_providers_and_their_companies_are_not_offered_a_trial(): void
    {
        $provider = $this->admin(['name' => 'Provider', 'code' => 'P-1', 'account_type_id' => AccountType::TRAINING_PROVIDER]);
        $linked = $this->admin(['name' => 'Linked', 'code' => 'L-1', 'training_provider_company_id' => $provider->company_id]);

        $this->assertFalse(FreeTrial::eligible($provider->company));
        $this->assertFalse(FreeTrial::eligible($linked->company));
    }

    public function test_a_paid_package_ends_the_trial(): void
    {
        $user = $this->admin(['name' => 'New', 'code' => 'NW-1']);
        $this->actingAs($user)->post('/plans/trial');

        FreeTrial::end($user->company_id);

        $this->assertNull(FreeTrial::running($user->company_id));
        $this->assertFalse(SubscriptionPlanController::hasActiveSafety($user->company_id));
    }
}

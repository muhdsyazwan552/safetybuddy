<?php

namespace Tests\Feature;

use App\Models\AccountType;
use App\Models\Company;
use App\Models\User;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\URL;
use Tests\TestCase;

class CompanyEmailVerificationTest extends TestCase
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
            $table->string('email');
            $table->string('address');
            $table->string('contact');
            $table->string('status');
            $table->string('code')->nullable();
            $table->string('uuid')->nullable();
            $table->unsignedBigInteger('account_type_id')->default(1);
            $table->unsignedBigInteger('training_provider_company_id')->nullable();
            $table->timestamp('provider_linked_at')->nullable();
            $table->timestamps();
        });

        Schema::create('subscription_plans', function (Blueprint $table) {
            $table->id();
            $table->string('audience');
            $table->timestamps();
        });

        Schema::create('subscriptions_company', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('company_id');
            $table->unsignedBigInteger('subscription_plan_id');
            $table->string('status');
            $table->date('start_date');
            $table->date('end_date');
            $table->timestamps();
            $table->boolean('is_trial')->default(false);
            $table->string('trial_registration_no')->nullable();
        });

        Schema::create('series_code_counters', function (Blueprint $table) {
            $table->string('scope')->primary();
            $table->unsignedInteger('next_number');
        });

        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email')->unique();
            $table->string('password');
            $table->string('phone')->nullable();
            $table->string('address')->nullable();
            $table->unsignedBigInteger('company_id')->nullable();
            $table->unsignedInteger('role_id')->nullable();
            $table->boolean('email_verification_required')->default(false);
            $table->timestamp('email_verified_at')->nullable();
            $table->timestamp('deactivated_at')->nullable();
            $table->rememberToken();
            $table->timestamps();
        });

        Notification::fake();
    }

    public function test_registration_requires_email_verification_before_login(): void
    {
        $response = $this->postJson('/register', [
            'name' => 'Example Company',
            'email' => 'owner@example.com',
            'phone' => '0123456789',
            'address' => 'Kuala Lumpur',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'terms' => true,
        ]);

        $response->assertOk()->assertJsonPath('redirect', route('verification.notice'));
        $user = User::where('email', 'owner@example.com')->firstOrFail();
        $this->assertTrue($user->email_verification_required);
        $this->assertNull($user->email_verified_at);
        $this->assertSame(2, $user->role_id);
        Notification::assertSentTo($user, VerifyEmail::class);

        $this->post('/login', ['email' => 'owner@example.com', 'password' => 'password123'])
            ->assertRedirect(route('verification.notice'));
        $this->assertGuest();

        $this->actingAs($user)->get('/plans')->assertRedirect(route('verification.notice'));
    }

    public function test_register_now_links_the_company_to_a_verified_training_provider_only(): void
    {
        $provider = Company::create(['name' => 'Provider', 'email' => 'p@example.com', 'address' => 'KL', 'contact' => '1', 'status' => 'active', 'account_type_id' => AccountType::TRAINING_PROVIDER]);
        $plan = DB::table('subscription_plans')->insertGetId(['audience' => 'training_provider']);
        DB::table('subscriptions_company')->insert(['company_id' => $provider->id, 'subscription_plan_id' => $plan, 'status' => 'active', 'start_date' => today()->subDay()->toDateString(), 'end_date' => today()->addYear()->toDateString()]);
        $form = fn (string $email, string $uuid) => [
            'name' => 'Trainee', 'email' => $email, 'phone' => '0123456789', 'address' => 'Kuala Lumpur',
            'password' => 'password123', 'password_confirmation' => 'password123', 'terms' => true, 'provider' => $uuid,
        ];

        $this->postJson('/register', $form('trainee@example.com', $provider->uuid))->assertOk();
        $company = User::where('email', 'trainee@example.com')->firstOrFail()->company;
        $this->assertSame($provider->id, (int) $company->training_provider_company_id);
        $this->assertSame(AccountType::UNDER_TRAINING_PROVIDER, (int) $company->account_type_id);
        $this->assertNotNull($company->provider_linked_at);

        // a company that is not a verified provider cannot be registered under
        $this->postJson('/register', $form('other@example.com', $company->uuid))->assertJsonValidationErrors('provider');
        $this->assertNull(User::where('email', 'other@example.com')->first());
    }

    public function test_valid_signed_link_verifies_email_and_expired_link_does_not(): void
    {
        $user = User::create([
            'name' => 'Example Company',
            'email' => 'owner@example.com',
            'password' => 'password123',
            'role_id' => 2,
            'email_verification_required' => true,
        ]);

        $parameters = ['id' => $user->id, 'hash' => sha1($user->getEmailForVerification())];
        $expired = URL::temporarySignedRoute('verification.verify', now()->subMinute(), $parameters);
        $this->get($expired)->assertForbidden();
        $this->assertNull($user->fresh()->email_verified_at);

        $valid = URL::temporarySignedRoute('verification.verify', now()->addMinutes(60), $parameters);
        $this->get($valid)->assertRedirect(route('admin.login'));
        $this->assertNotNull($user->fresh()->email_verified_at);
    }

    public function test_unverified_user_can_request_another_link(): void
    {
        $user = User::create([
            'name' => 'Example Company',
            'email' => 'owner@example.com',
            'password' => 'password123',
            'role_id' => 2,
            'email_verification_required' => true,
        ]);

        $this->post('/email/verification-notification', ['email' => $user->email])
            ->assertRedirect(route('verification.notice'));

        Notification::assertSentTo($user, VerifyEmail::class);
    }
}

<?php

namespace Tests\Feature;

use App\Models\User;
use App\Support\Phone;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class PhoneValidationTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        config()->set('database.default', 'sqlite');
        config()->set('database.connections.sqlite.database', ':memory:');
        DB::purge('sqlite');
        $this->withoutMiddleware(\App\Http\Middleware\EnsureCompanyPurchased::class);
        Mail::fake();

        Schema::create('company', function (Blueprint $table) {
            $table->id();
            $table->string('uuid')->nullable();
            $table->string('name');
            $table->string('code')->nullable();
            $table->string('email')->nullable();
            $table->string('contact')->nullable();
            $table->string('whatsapp')->nullable();
            $table->string('registration_no')->nullable();
            $table->string('address')->nullable();
            $table->string('city')->nullable();
            $table->string('postcode')->nullable();
            $table->string('state')->nullable();
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->timestamps();
        });
        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email');
            $table->string('password');
            $table->string('phone')->nullable();
            $table->unsignedBigInteger('company_id')->nullable();
            $table->unsignedInteger('role_id');
            $table->timestamp('deactivated_at')->nullable();
            $table->timestamps();
        });
        Schema::create('roles', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('display_name')->nullable();
        });
        Schema::create('company_staff', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('company_id');
            $table->unsignedBigInteger('user_id')->nullable();
            $table->unsignedInteger('role_id');
            $table->string('code')->nullable();
            $table->unsignedInteger('serial_no')->nullable();
            $table->string('name');
            $table->string('email')->nullable();
            $table->string('contact')->nullable();
            $table->string('status')->nullable();
            $table->timestamps();
        });
        Schema::create('series_code_counters', function (Blueprint $table) {
            $table->string('scope')->primary();
            $table->unsignedBigInteger('next_number');
        });
        Schema::create('subcon_company', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('company_id');
            $table->string('name')->nullable();
            $table->string('email')->nullable();
            $table->string('contact')->nullable();
            $table->string('status')->nullable();
            $table->string('public_token')->nullable();
            $table->timestamps();
        });
        Schema::create('subcon_staff', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('company_id');
            $table->string('name');
            $table->string('email')->nullable();
            $table->string('contact')->nullable();
            $table->string('role')->nullable();
            $table->string('status')->nullable();
            $table->timestamps();
        });

        // seat limits: a plan that allows plenty of every tier
        Schema::create('modules', function (Blueprint $table) {
            $table->id();
            $table->string('code');
        });
        Schema::create('subscription_plans', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->unsignedInteger('manager_limit');
            $table->unsignedInteger('supervisor_limit');
            $table->unsignedInteger('inspector_limit');
            $table->unsignedInteger('contractor_limit');
        });
        Schema::create('subscriptions_company', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('company_id');
            $table->unsignedBigInteger('module_id');
            $table->unsignedBigInteger('subscription_plan_id')->nullable();
            $table->date('start_date');
            $table->date('end_date');
            $table->string('status');
            $table->boolean('is_trial')->default(false);
            $table->string('trial_registration_no')->nullable();
        });
        Schema::create('subscription_plan_requests', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('subscription_id');
            $table->unsignedBigInteger('plan_id');
            $table->string('status');
        });
        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->string('payment_status')->nullable();
        });
        Schema::create('subscription_addons', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('company_id');
            $table->string('type')->default('inspector');
            $table->unsignedInteger('quantity');
            $table->unsignedBigInteger('payment_id')->nullable();
        });
        DB::table('modules')->insert(['id' => 1, 'code' => 'SB360-WSIS']);
        DB::table('subscription_plans')->insert(['id' => 1, 'name' => 'Big', 'manager_limit' => 20, 'supervisor_limit' => 20, 'inspector_limit' => 20, 'contractor_limit' => 20]);
        DB::table('subscriptions_company')->insert([
            'id' => 1, 'company_id' => 2, 'module_id' => 1, 'subscription_plan_id' => 1,
            'start_date' => today()->subDay(), 'end_date' => today()->addYear(), 'status' => 'active',
        ]);

        DB::table('company')->insert(['id' => 2, 'name' => 'Acme', 'code' => 'AC-000001', 'email' => 'acme@example.com']);
        DB::table('users')->insert([
            'id' => 1, 'name' => 'Owner', 'email' => 'owner@example.com',
            'password' => 'unused', 'company_id' => 2, 'role_id' => 2,
        ]);
        $this->actingAs(User::findOrFail(1));
    }

    private function staff(string $email, string $contact)
    {
        return $this->postJson(route('staff.store'), [
            'name' => 'Aminah', 'email' => $email, 'contact' => $contact, 'role_id' => 7,
        ]);
    }

    public function test_company_staff_phone_is_stored_as_e164(): void
    {
        $this->staff('aminah@example.com', '012-345 6789')->assertOk();

        $this->assertSame('+60123456789', DB::table('company_staff')->value('contact'));
        $this->assertSame('+60123456789', DB::table('users')->where('email', 'aminah@example.com')->value('phone'));
    }

    public function test_same_number_in_another_spelling_is_rejected(): void
    {
        $this->staff('first@example.com', '0123456789')->assertOk();

        $this->staff('second@example.com', '+60 12 345 6789')
            ->assertStatus(422)->assertJsonValidationErrors('contact');
        $this->assertSame(1, DB::table('company_staff')->count());
    }

    public function test_foreign_number_is_rejected_with_message(): void
    {
        $this->staff('sg@example.com', '+65 9123 4567')
            ->assertStatus(422)
            ->assertJsonPath('errors.contact.0', Phone::MESSAGE);
        $this->assertSame(0, DB::table('company_staff')->count());
    }

    public function test_blank_optional_whatsapp_saves_null(): void
    {
        DB::table('company')->where('id', 2)->update(['whatsapp' => '+60123456789']);

        $this->put(route('company.details.update'), [
            'name' => 'Acme', 'contact' => '', 'whatsapp' => '',
        ])->assertSessionHasNoErrors();

        $company = DB::table('company')->find(2);
        $this->assertNull($company->whatsapp);
        $this->assertNull($company->contact);
    }

    public function test_status_only_toggle_keeps_working_with_legacy_phone(): void
    {
        $contractor = DB::table('subcon_company')->insertGetId(['company_id' => 2, 'name' => 'Sub', 'public_token' => 'tok']);
        $worker = DB::table('subcon_staff')->insertGetId([
            'company_id' => $contractor, 'name' => 'Ali', 'contact' => '0123456789', 'status' => 'active',
        ]);
        $key = \App\Models\SubconCompany::withoutGlobalScopes()->find($contractor)->leaderKey();

        $this->put(route('subcon.public.staff.update', ['token' => 'tok', 'staffId' => $worker]), [
            'name' => 'Ali', 'contact' => '0123456789', 'status' => 'inactive',
            'status_only' => true, 'leader_key' => $key,
        ])->assertSessionHasNoErrors();

        $row = DB::table('subcon_staff')->find($worker);
        $this->assertSame('inactive', $row->status);
        $this->assertSame('0123456789', $row->contact);
    }
}

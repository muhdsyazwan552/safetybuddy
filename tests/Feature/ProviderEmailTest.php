<?php

namespace Tests\Feature;

use App\Mail\ProviderMail;
use App\Models\AccountType;
use App\Models\Company;
use App\Models\ProviderEmail;
use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class ProviderEmailTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        config()->set('database.default', 'sqlite');
        config()->set('database.connections.sqlite.database', ':memory:');
        DB::purge('sqlite');

        Schema::create('company', function (Blueprint $table) {
            $table->id();
            foreach (['name', 'code', 'uuid', 'email', 'address', 'city', 'postcode', 'state', 'contact', 'whatsapp', 'registration_no', 'status'] as $column) {
                $table->string($column)->nullable();
            }
            $table->unsignedBigInteger('account_type_id')->default(1);
            $table->unsignedBigInteger('training_provider_company_id')->nullable();
            $table->timestamps();
        });
        (require database_path('migrations/2026_12_08_000002_add_provider_emails.php'))->up();
        (require database_path('migrations/2026_12_08_000003_add_payment_qr_to_company.php'))->up();
        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email');
            $table->string('password');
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
        Schema::create('subscriptions_company', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('company_id');
            $table->unsignedBigInteger('module_id');
            $table->string('status');
            $table->date('start_date');
            $table->date('end_date');
            $table->timestamps();
        });
        (require database_path('migrations/2026_12_09_000001_add_free_trial_to_subscriptions_company.php'))->up();
        Schema::create('series_code_counters', function (Blueprint $table) {
            $table->string('scope')->primary();
            $table->unsignedInteger('next_number');
        });
        // the provider here has no Training Provider package seeded; that gate is not what is tested
        $this->withoutMiddleware([\App\Http\Middleware\EnsureCompanyPurchased::class, \App\Http\Middleware\HandleInertiaRequests::class]);
        Mail::fake();
    }

    public function test_a_provider_sends_a_guide_and_then_a_required_receipt_to_its_own_company_only(): void
    {
        $provider = Company::create(['name' => 'Provider', 'code' => 'PR-1', 'email' => 'p@example.com', 'account_type_id' => AccountType::TRAINING_PROVIDER]);
        $customer = Company::create(['name' => 'Customer', 'code' => 'CU-1', 'email' => 'c@example.com', 'training_provider_company_id' => $provider->id]);
        $stranger = Company::create(['name' => 'Stranger', 'email' => 's@example.com']);
        $user = User::create(['name' => 'Admin', 'email' => 'a@example.com', 'password' => 'secret', 'company_id' => $provider->id, 'role_id' => 2]);
        $this->actingAs($user);
        config()->set('app.url', 'https://sbcmeri.com');

        // only digits, spaces and dashes are accepted as an account number
        $this->putJson('/company-details/payment', ['bank_account_no' => 'abc'])->assertJsonValidationErrors('bank_account_no');

        // no bank details yet: the guide cannot be sent
        $this->postJson("/training-provider/emails/{$customer->id}/guide", ['amount' => 1500])->assertJsonValidationErrors('send');
        // the template can still be looked at
        $empty = $this->postJson("/training-provider/emails/{$customer->id}/guide/preview", [])->assertOk()->json('html');
        $this->assertStringContainsString('(not set yet)', $empty);
        $this->assertStringContainsString('RM ______', $empty);
        $this->put('/company-details/payment', ['bank_name' => 'Maybank', 'bank_account_no' => '1234567890', 'bank_account_name' => 'Provider'])->assertRedirect('/profile#payment');
        $user->unsetRelation('company');

        $preview = $this->postJson("/training-provider/emails/{$customer->id}/guide/preview", ['amount' => 1500])->assertOk()->json('html');
        $this->assertStringContainsString('RM 1,500.00', $preview);
        $this->assertStringContainsString('1234567890', $preview);
        $this->assertStringContainsString('href="https://sbcmeri.com/login"', $preview);
        // the logo travels inside the email
        $this->assertStringContainsString('data:image/png;base64,', $preview);
        $this->assertStringNotContainsString('Payment QR code', $preview);
        // an uploaded QR travels inside the email
        \Illuminate\Support\Facades\Storage::fake('s3');
        $this->post('/company-details/qr', ['qr' => \Illuminate\Http\UploadedFile::fake()->image('qr.png', 200, 200)])->assertRedirect();
        $user->unsetRelation('company');
        $withQr = $this->postJson("/training-provider/emails/{$customer->id}/guide/preview", [])->assertOk()->json('html');
        $this->assertStringContainsString('Payment QR code', $withQr);
        $this->assertStringContainsString('data:image/png;base64,', $withQr);
        // the amount is required every time something is sent
        $this->postJson("/training-provider/emails/{$customer->id}/guide", [])->assertJsonValidationErrors('amount');
        Mail::assertNothingSent();
        $this->postJson("/training-provider/emails/{$customer->id}/guide", ['amount' => 1500])->assertRedirect();

        $module = DB::table('modules')->insertGetId(['code' => 'SB360-WSIS']);
        $receipt = ['amount' => 1500, 'payment_date' => today()->toDateString(), 'payment_method' => 'Cash'];
        // a receipt needs an active package
        $this->postJson("/training-provider/emails/{$customer->id}/receipt", $receipt)->assertJsonValidationErrors('send');
        DB::table('subscriptions_company')->insert(['company_id' => $customer->id, 'module_id' => $module, 'status' => 'active', 'start_date' => today()->toDateString(), 'end_date' => today()->addYear()->toDateString()]);
        $this->assertSame([$customer->id], ProviderEmail::companiesNeedingReceipt($provider->id));
        $blank = $this->postJson("/training-provider/emails/{$customer->id}/receipt/preview", ['payment_date' => today()->toDateString(), 'payment_method' => 'Cash'])->assertOk()->json('html');
        $this->assertStringContainsString('RM ______', $blank);

        $this->postJson("/training-provider/emails/{$customer->id}/receipt", $receipt)->assertRedirect();
        $this->assertSame([], ProviderEmail::companiesNeedingReceipt($provider->id));
        // sending again keeps the same number
        $this->postJson("/training-provider/emails/{$customer->id}/receipt", $receipt)->assertRedirect();
        $this->assertSame(['PR-1/RCP/001'], ProviderEmail::where('type', 'receipt')->pluck('receipt_no')->unique()->values()->all());
        Mail::assertSent(ProviderMail::class, 3);
        // the attached PDF receipt builds with the same header
        $sent = Mail::sent(ProviderMail::class, fn (ProviderMail $mail) => $mail->type === 'receipt')->first();
        $this->assertStringStartsWith('%PDF', \Barryvdh\DomPDF\Facade\Pdf::loadView('emails.provider-receipt', $sent->data)->output());

        $this->postJson("/training-provider/emails/{$stranger->id}/guide", ['amount' => 1500])->assertNotFound();
    }
}

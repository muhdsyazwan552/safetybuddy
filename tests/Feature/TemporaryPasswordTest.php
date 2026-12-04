<?php

namespace Tests\Feature;

use App\Mail\TemporaryPasswordMail;
use App\Models\User;
use App\Support\TemporaryPassword;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class TemporaryPasswordTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        config()->set('database.default', 'sqlite');
        config()->set('database.connections.sqlite.database', ':memory:');
        DB::purge('sqlite');

        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email');
            $table->string('password');
            $table->unsignedBigInteger('company_id')->nullable();
            $table->unsignedBigInteger('role_id');
            $table->string('remember_token')->nullable();
            $table->boolean('stay_signed_in')->default(true);
            $table->boolean('email_verification_required')->default(false);
            $table->timestamp('deactivated_at')->nullable();
            $table->timestamps();
        });
        (require base_path('database/migrations/2026_12_04_000001_add_temporary_password_to_users.php'))->up();

        // role 7 = inspector: no company package check is needed to sign in
        DB::table('users')->insert(['id' => 1, 'name' => 'Ali', 'email' => 'ali@example.com', 'password' => Hash::make('OldPass#1234'), 'role_id' => 7]);
        Mail::fake();
        $this->withoutMiddleware(\Illuminate\Foundation\Http\Middleware\VerifyCsrfToken::class);
        $this->withoutMiddleware(\App\Http\Middleware\HandleInertiaRequests::class);
    }

    private function user(): User
    {
        return User::findOrFail(1);
    }

    private function login(string $password, string $email = 'ali@example.com')
    {
        return $this->post('/login', ['email' => $email, 'password' => $password]);
    }

    public function test_generated_password_is_a_word_a_symbol_and_four_numbers(): void
    {
        foreach (range(1, 50) as $i) {
            $this->assertMatchesRegularExpression('/^[A-Z][a-z]{3,}[#@!$]\d{4}$/', TemporaryPassword::generate());
        }
    }

    public function test_forgot_password_emails_a_temporary_password_and_keeps_the_old_one(): void
    {
        $this->post('/forgot-password', ['email' => 'ali@example.com'])->assertSessionHas('success');

        Mail::assertSent(TemporaryPasswordMail::class, fn ($mail) => $mail->hasTo('ali@example.com')
            && Hash::check($mail->password, $this->user()->temp_password));
        $this->assertTrue(Hash::check('OldPass#1234', $this->user()->password));
    }

    public function test_unknown_and_deactivated_emails_get_the_same_answer_and_no_mail(): void
    {
        $this->post('/forgot-password', ['email' => 'nobody@example.com'])->assertSessionHas('success');
        DB::table('users')->update(['deactivated_at' => now()]);
        $this->post('/forgot-password', ['email' => 'ali@example.com'])->assertSessionHas('success');

        Mail::assertNothingSent();
    }

    public function test_only_one_email_per_account_in_a_few_minutes(): void
    {
        $this->post('/forgot-password', ['email' => 'ali@example.com']);
        $this->post('/forgot-password', ['email' => 'ali@example.com']);

        Mail::assertSent(TemporaryPasswordMail::class, 1);
    }

    public function test_temporary_password_becomes_the_password_without_forcing_a_change(): void
    {
        $temporary = TemporaryPassword::issue($this->user(), 30);

        $this->login($temporary)->assertRedirect('/inspector/dashboard');
        $this->assertAuthenticated();
        $this->assertNull($this->user()->temp_password);

        // it stays the password, also after the 30 minutes
        $this->post('/logout');
        $this->travel(31)->minutes();
        $this->login($temporary)->assertRedirect('/inspector/dashboard');

        // changing it is the user's choice
        $this->put('/password', ['current_password' => $temporary, 'password' => 'Brand-new-9', 'password_confirmation' => 'Brand-new-9'])
            ->assertSessionHasNoErrors();
        $this->assertTrue(Hash::check('Brand-new-9', $this->user()->password));
    }

    public function test_expired_temporary_password_is_refused(): void
    {
        $temporary = TemporaryPassword::issue($this->user(), 30);
        $this->travel(31)->minutes();

        $this->login($temporary)->assertSessionHasErrors('email');
        $this->assertGuest();
    }

    public function test_normal_sign_in_cancels_a_pending_temporary_password(): void
    {
        TemporaryPassword::issue($this->user(), 30);
        $this->login('OldPass#1234');

        $this->assertNull($this->user()->temp_password);
    }

    public function test_changing_password_from_settings_needs_the_current_one(): void
    {
        $this->actingAs($this->user())
            ->put('/password', ['password' => 'Brand-new-9', 'password_confirmation' => 'Brand-new-9'])
            ->assertSessionHasErrors('current_password');
    }

    public function test_login_gives_one_message_and_stops_after_five_tries(): void
    {
        $wrong = $this->login('nope')->assertSessionHasErrors('email');
        $message = session('errors')->first('email');
        $this->login('nope', 'nobody@example.com');
        $this->assertSame($message, session('errors')->first('email'));

        foreach (range(1, 4) as $i) {
            $this->login('nope');
        }
        $this->login('OldPass#1234')->assertSessionHasErrors('email');
        $this->assertStringContainsString('Too many', session('errors')->first('email'));
        $this->assertGuest();
    }

}

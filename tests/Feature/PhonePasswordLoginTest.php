<?php

namespace Tests\Feature;

use App\Models\User;
use App\Support\TemporaryPassword;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class PhonePasswordLoginTest extends TestCase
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

        // staff password = their phone number as first registered; role 7 = inspector (no package check)
        DB::table('users')->insert(['id' => 1, 'name' => 'Ali', 'email' => 'ali@example.com', 'password' => Hash::make('0123456789'), 'role_id' => 7]);
        $this->withoutMiddleware(\Illuminate\Foundation\Http\Middleware\VerifyCsrfToken::class);
        $this->withoutMiddleware(\App\Http\Middleware\HandleInertiaRequests::class);
    }

    private function login(string $password)
    {
        return $this->post('/login', ['email' => 'ali@example.com', 'password' => $password]);
    }

    public function test_staff_signs_in_with_phone_typed_with_dashes(): void
    {
        $this->login('012-345 6789')->assertRedirect('/inspector/dashboard');
        $this->assertAuthenticated();
    }

    public function test_staff_signs_in_with_international_spelling(): void
    {
        $this->login('+60 12-345 6789')->assertRedirect('/inspector/dashboard');
        $this->assertAuthenticated();
    }

    public function test_phone_spelling_cancels_a_pending_temporary_password(): void
    {
        TemporaryPassword::issue(User::findOrFail(1), 30);

        $this->login('+60123456789');

        $this->assertAuthenticated();
        $this->assertNull(User::findOrFail(1)->temp_password);
    }

    public function test_staff_with_dash_only_legacy_hash_signs_in_with_local_digits(): void
    {
        DB::table('users')->update(['password' => Hash::make('012-3456789')]);

        $this->login('0123456789')->assertRedirect('/inspector/dashboard');
        $this->assertAuthenticated();
    }

    public function test_wrong_number_still_fails(): void
    {
        $this->login('012-345 6780')->assertSessionHasErrors('email');
        $this->assertGuest();
    }

    public function test_deactivated_user_cannot_use_phone_spelling(): void
    {
        DB::table('users')->update(['deactivated_at' => now()]);

        $this->login('012-345 6789')->assertSessionHasErrors('email');
        $this->assertGuest();
    }
}

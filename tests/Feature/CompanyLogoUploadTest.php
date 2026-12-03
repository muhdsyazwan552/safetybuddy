<?php

namespace Tests\Feature;

use App\Models\User;
use App\Http\Middleware\EnsureCompanyPurchased;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CompanyLogoUploadTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        config()->set('database.default', 'sqlite');
        config()->set('database.connections.sqlite.database', ':memory:');
        DB::purge('sqlite');

        Schema::create('roles', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('display_name');
        });
        Schema::create('company', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('logo_path')->nullable();
            $table->timestamps();
        });
        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email');
            $table->string('password');
            $table->unsignedBigInteger('company_id');
            $table->unsignedBigInteger('role_id');
            $table->timestamps();
        });

        DB::table('roles')->insert(['id' => 2, 'name' => 'admin', 'display_name' => 'Company admin']);
        DB::table('company')->insert([['id' => 2, 'name' => 'Own company'], ['id' => 3, 'name' => 'Other company']]);
        DB::table('users')->insert(['id' => 1, 'name' => 'Owner', 'email' => 'owner@example.com', 'password' => 'unused', 'company_id' => 2, 'role_id' => 2]);
        Storage::fake('public');
        Storage::fake('s3');
        $this->withoutMiddleware(EnsureCompanyPurchased::class);
    }

    public function test_company_admin_can_upload_and_replace_only_their_company_logo(): void
    {
        $user = User::findOrFail(1);

        $this->actingAs($user)->post(route('company.details.logo'), ['logo' => UploadedFile::fake()->image('first.png')])
            ->assertRedirect('/profile#company');
        $first = DB::table('company')->where('id', 2)->value('logo_path');
        $this->assertMatchesRegularExpression('#^uploads/companies/2/logos/images/\d{4}/\d{2}/SB-[0-9A-Z]{26}\.png$#', $first);
        Storage::disk('s3')->assertExists($first);
        Storage::disk('public')->assertMissing($first);

        $this->actingAs($user)->post(route('company.details.logo'), ['logo' => UploadedFile::fake()->image('second.jpg')])
            ->assertRedirect('/profile#company');
        $second = DB::table('company')->where('id', 2)->value('logo_path');
        Storage::disk('s3')->assertExists($second);
        Storage::disk('s3')->assertMissing($first);
        $this->assertNull(DB::table('company')->where('id', 3)->value('logo_path'));
    }

    public function test_replacing_a_legacy_logo_cleans_up_its_local_file(): void
    {
        $legacy = 'company-logos/legacy.png';
        Storage::disk('public')->put($legacy, 'legacy logo');
        DB::table('company')->where('id', 2)->update(['logo_path' => $legacy]);

        $this->actingAs(User::findOrFail(1))->post(route('company.details.logo'), ['logo' => UploadedFile::fake()->image('new.png')])
            ->assertRedirect('/profile#company');

        Storage::disk('s3')->assertExists(DB::table('company')->where('id', 2)->value('logo_path'));
        Storage::disk('public')->assertMissing($legacy);
    }

    public function test_company_logo_must_be_an_allowed_image_under_ten_megabytes(): void
    {
        $this->actingAs(User::findOrFail(1))->post(route('company.details.logo'), ['logo' => UploadedFile::fake()->create('notes.txt', 1)])
            ->assertSessionHasErrors('logo');
        $this->actingAs(User::findOrFail(1))->post(route('company.details.logo'), ['logo' => UploadedFile::fake()->image('large.png')->size(11000)])
            ->assertSessionHasErrors('logo');
        $this->assertNull(DB::table('company')->where('id', 2)->value('logo_path'));
    }
}

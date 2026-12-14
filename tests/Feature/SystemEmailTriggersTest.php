<?php

namespace Tests\Feature;

use App\Mail\TemplateMail;
use App\Models\SubconCompany;
use App\Models\User;
use App\Support\SystemEmails;
use App\Support\SystemMail;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

/** Who receives which system email, and that a mail problem never breaks the action that sent it. */
class SystemEmailTriggersTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        config()->set('database.default', 'sqlite');
        config()->set('database.connections.sqlite.database', ':memory:');
        config()->set('app.url', 'https://app.example');
        DB::purge('sqlite');

        Schema::create('company', function (Blueprint $table) {
            $table->id();
            foreach (['name', 'code', 'uuid', 'email', 'contact'] as $column) {
                $table->string($column)->nullable();
            }
            $table->unsignedBigInteger('account_type_id')->default(1);
            $table->unsignedBigInteger('training_provider_company_id')->nullable();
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
        Schema::create('subcon_company', function (Blueprint $table) {
            $table->id();
            foreach (['name', 'code', 'email', 'contact', 'status', 'public_token'] as $column) {
                $table->string($column)->nullable();
            }
            $table->unsignedBigInteger('company_id');
            $table->timestamps();
        });

        Mail::fake();
    }

    private function sent(string $template): \Illuminate\Support\Collection
    {
        return Mail::sent(TemplateMail::class, fn ($mail) => $mail->template === $template);
    }

    public function test_a_verified_company_admin_gets_the_plans_guide(): void
    {
        DB::table('company')->insert(['id' => 1, 'name' => 'Mega Build']);
        $admin = User::forceCreate(['name' => 'Siti', 'email' => 'siti@example.com', 'company_id' => 1, 'role_id' => 2]);

        SystemEmails::companyVerified($admin);

        $mails = $this->sent('welcome-company-admin');
        $this->assertCount(1, $mails);
        $this->assertTrue($mails->first()->hasTo('siti@example.com'));
        $this->assertSame('https://app.example/plans', $mails->first()->data['plansUrl']);
        $this->assertCount(0, $this->sent('welcome-under-provider'));
    }

    public function test_a_company_that_joined_through_a_provider_gets_the_activation_guide_and_the_provider_is_told(): void
    {
        DB::table('company')->insert([
            ['id' => 1, 'name' => 'SafeTrain', 'contact' => '-', 'email' => 'st@example.com', 'account_type_id' => 2, 'training_provider_company_id' => null],
            ['id' => 2, 'name' => 'RI Engineering', 'contact' => '013', 'email' => null, 'account_type_id' => 3, 'training_provider_company_id' => 1],
        ]);
        User::forceCreate(['name' => 'Lim', 'email' => 'lim@example.com', 'company_id' => 1, 'role_id' => 2]);
        $trainee = User::forceCreate(['name' => 'Rahman', 'email' => 'rahman@example.com', 'company_id' => 2, 'role_id' => 2]);

        SystemEmails::companyVerified($trainee);

        $welcome = $this->sent('welcome-under-provider');
        $this->assertCount(1, $welcome);
        $this->assertTrue($welcome->first()->hasTo('rahman@example.com'));
        $this->assertSame('SafeTrain', $welcome->first()->data['providerName']);
        $this->assertNull($welcome->first()->data['providerContact'], 'a "-" contact is left out');
        $this->assertCount(0, $this->sent('welcome-company-admin'));

        $toProvider = $this->sent('provider-new-trainee');
        $this->assertCount(1, $toProvider);
        $this->assertTrue($toProvider->first()->hasTo('lim@example.com'));
        $this->assertSame('rahman@example.com', $toProvider->first()->data['traineeEmail']);
        $this->assertSame('https://app.example/training-provider/trainees/2', $toProvider->first()->data['traineeUrl']);
    }

    public function test_a_new_contractor_gets_its_leader_and_staff_links(): void
    {
        DB::table('company')->insert(['id' => 1, 'name' => 'Mega Build', 'contact' => '03-1234']);
        DB::table('subcon_company')->insert(['id' => 9, 'name' => 'Jaya Scaffold', 'email' => 'jaya@example.com', 'company_id' => 1, 'public_token' => 'TOKEN123']);
        $contractor = SubconCompany::find(9);

        SystemEmails::contractorWelcome($contractor);

        $mail = $this->sent('welcome-contractor')->first();
        $this->assertTrue($mail->hasTo('jaya@example.com'));
        $this->assertSame('Mega Build', $mail->data['mainCompanyName']);
        $this->assertSame('https://app.example/subcon/TOKEN123/staff', $mail->data['staffUrl']);
        $this->assertSame('https://app.example/subcon/TOKEN123/leader/'.$contractor->leaderKey(), $mail->data['leaderUrl']);
    }

    public function test_staff_welcome_carries_the_tier_and_password(): void
    {
        $this->assertTrue(SystemEmails::staffWelcome('Ahmad', 'ahmad@example.com', '0123456789', 4, 'Supervisor', 'Mega Build'));

        $mail = $this->sent('welcome-staff')->first();
        $this->assertSame(4, $mail->data['roleId']);
        $this->assertStringContainsString('2nd Tier', $mail->render());
    }

    public function test_nothing_is_sent_to_an_invalid_address(): void
    {
        SystemMail::send('not-an-email', 'Hi', 'order-placed');
        SystemMail::send(null, 'Hi', 'order-placed');

        $this->assertFalse(SystemMail::sendNow('', 'Hi', 'order-placed'));
        Mail::assertNothingSent();
    }

    public function test_an_email_started_in_a_transaction_waits_for_the_commit(): void
    {
        $data = ['name' => 'Nurul', 'total' => 1, 'reviewUrl' => 'https://app.example/r'];

        try {
            DB::transaction(function () use ($data) {
                SystemMail::send('a@example.com', 'Hi', 'contractor-staff-pending', $data);
                throw new \RuntimeException('save failed');
            });
        } catch (\RuntimeException) {
        }
        Mail::assertNothingSent();

        DB::transaction(function () use ($data) {
            SystemMail::send('b@example.com', 'Hi', 'contractor-staff-pending', $data);
            Mail::assertNothingSent();
        });
        Mail::assertSent(TemplateMail::class, fn ($mail) => $mail->hasTo('b@example.com'));
    }

    public function test_a_mail_server_failure_does_not_break_the_action(): void
    {
        Mail::shouldReceive('to')->andThrow(new \RuntimeException('SMTP down'));

        SystemMail::send('a@example.com', 'Hi', 'contractor-staff-pending', []);
        $this->assertFalse(SystemMail::sendNow('a@example.com', 'Hi', 'contractor-staff-pending', []));
    }

    public function test_device_names_are_read_from_the_browser(): void
    {
        $this->assertSame('Chrome on Windows', SystemEmails::device('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'));
        $this->assertSame('Safari on iPhone / iPad', SystemEmails::device('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1'));
        $this->assertNull(SystemEmails::device(null));
    }
}

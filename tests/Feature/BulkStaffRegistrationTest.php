<?php

namespace Tests\Feature;

use App\Models\SubconCompany;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class BulkStaffRegistrationTest extends TestCase
{
    private string $key;

    private array $topics;

    protected function setUp(): void
    {
        parent::setUp();

        config()->set('database.default', 'sqlite');
        config()->set('database.connections.sqlite.database', ':memory:');
        DB::purge('sqlite');

        Schema::create('safety_induction_topics', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('company_id');
            $table->unsignedTinyInteger('default_key')->nullable();
            $table->string('title');
            $table->unsignedInteger('sort_order');
            $table->boolean('is_active');
            $table->boolean('is_customised');
            $table->timestamps();
        });
        Schema::create('safety_induction_items', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('topic_id');
            $table->unsignedInteger('sort_order');
            $table->string('type');
            $table->text('content');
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
            $table->string('code')->nullable();
            $table->string('status')->nullable();
            $table->string('public_token')->nullable();
            $table->timestamps();
        });
        Schema::create('subcon_staff', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('company_id');
            $table->string('code')->nullable();
            $table->unsignedInteger('serial_no')->nullable();
            $table->string('name');
            $table->string('email')->nullable();
            $table->string('contact')->nullable();
            $table->string('role')->nullable();
            $table->string('status')->nullable();
            $table->boolean('is_safetypassport')->default(false);
            $table->string('passport_method', 20)->default('self');
            $table->string('sp_briefing_status')->nullable();
            $table->date('sp_briefing_date')->nullable();
            $table->timestamps();
        });

        $id = DB::table('subcon_company')->insertGetId(['company_id' => 2, 'name' => 'Alpha', 'code' => 'DJ/ACW', 'status' => 'active', 'public_token' => 'tok']);
        $this->key = SubconCompany::withoutGlobalScopes()->find($id)->leaderKey();
        $this->topics = \App\Support\SubconCompliance::topicsFor(SubconCompany::withoutGlobalScopes()->find($id))->pluck('id')->all();
    }

    private function send(array $staff, array $overrides = [])
    {
        return $this->post(route('subcon.public.staff.bulk', ['token' => 'tok']), array_merge([
            'leader_key' => $this->key,
            'passport_topics' => $this->topics,
            'staff' => $staff,
        ], $overrides));
    }

    public function test_leader_registers_a_group_in_one_go(): void
    {
        $this->send([
            ['name' => ' Ahmad bin Ali ', 'contact' => '012-345 6789', 'role' => 'Welder', 'email' => ''],
            ['name' => 'Siti Aminah', 'contact' => '0111234 5678', 'role' => '', 'email' => 'siti@example.com'],
        ])->assertSessionHasNoErrors()->assertRedirect();

        $rows = DB::table('subcon_staff')->orderBy('id')->get();
        $this->assertCount(2, $rows);
        $this->assertSame('Ahmad bin Ali', $rows[0]->name);
        $this->assertSame('+60123456789', $rows[0]->contact);
        $this->assertSame('Staff', $rows[1]->role);
        $this->assertSame(['DJ/ACW/STF/001', 'DJ/ACW/STF/002'], [$rows[0]->code, $rows[1]->code]);
        foreach ($rows as $row) {
            $this->assertSame('pending', $row->status);
            $this->assertEquals(1, $row->is_safetypassport);
            $this->assertSame('leader_briefing', $row->passport_method);
        }
    }

    public function test_staff_link_without_leader_key_is_refused(): void
    {
        $this->send([['name' => 'A', 'contact' => '0123456789']], ['leader_key' => 'wrong'])->assertForbidden();
        $this->assertSame(0, DB::table('subcon_staff')->count());
    }

    public function test_every_topic_must_be_ticked(): void
    {
        $this->send([['name' => 'A', 'contact' => '0123456789']], ['passport_topics' => array_slice($this->topics, 1)])
            ->assertSessionHasErrors('passport_topics');
        $this->assertSame(0, DB::table('subcon_staff')->count());
    }

    public function test_same_phone_twice_in_the_list_saves_nobody(): void
    {
        $this->send([
            ['name' => 'A', 'contact' => '0123456789'],
            ['name' => 'B', 'contact' => '+60 12-345 6789'],
        ])->assertSessionHasErrors('staff.1.contact');
        $this->assertSame(0, DB::table('subcon_staff')->count());
    }

    public function test_phone_already_in_the_company_is_flagged_on_its_row(): void
    {
        DB::table('subcon_staff')->insert(['company_id' => 1, 'name' => 'Old', 'contact' => '+60198765432', 'status' => 'active']);

        $this->send([
            ['name' => 'New', 'contact' => '0123456789'],
            ['name' => 'Again', 'contact' => '019-876 5432'],
        ])->assertSessionHasErrors('staff.1.contact')->assertSessionDoesntHaveErrors('staff.0.contact');
        $this->assertSame(1, DB::table('subcon_staff')->count());
    }

    public function test_invalid_rows_are_reported_by_position(): void
    {
        $this->send([
            ['name' => '', 'contact' => '0123456789'],
            ['name' => 'B', 'contact' => '0123'],
        ])->assertSessionHasErrors(['staff.0.name', 'staff.1.contact']);
        $this->assertSame(0, DB::table('subcon_staff')->count());
    }

    public function test_at_most_fifty_at_a_time(): void
    {
        $staff = [];
        for ($i = 0; $i < 51; $i++) {
            $staff[] = ['name' => "W{$i}", 'contact' => '01234'.str_pad((string) $i, 5, '0', STR_PAD_LEFT)];
        }
        $this->send($staff)->assertSessionHasErrors('staff');
        $this->assertSame(0, DB::table('subcon_staff')->count());
    }
}

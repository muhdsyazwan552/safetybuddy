<?php

namespace Tests\Feature;

use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class NormalisePhoneMigrationTest extends TestCase
{
    private const COLUMNS = [
        ['users', 'phone'],
        ['company', 'contact'],
        ['company', 'whatsapp'],
        ['company_staff', 'contact'],
        ['subcon_company', 'contact'],
        ['subcon_staff', 'contact'],
    ];

    protected function setUp(): void
    {
        parent::setUp();

        config()->set('database.default', 'sqlite');
        config()->set('database.connections.sqlite.database', ':memory:');
        DB::purge('sqlite');

        foreach (['users' => ['phone'], 'company' => ['contact', 'whatsapp'], 'company_staff' => ['contact'], 'subcon_company' => ['contact'], 'subcon_staff' => ['contact']] as $table => $cols) {
            Schema::create($table, function (Blueprint $t) use ($cols) {
                $t->id();
                foreach ($cols as $c) {
                    $t->string($c)->nullable();
                }
            });
        }
    }

    public function test_existing_rows_are_converted_and_junk_is_left_alone(): void
    {
        $values = ['0189736328', '+60 18-973 6328', '-', '999999', '1300-88-1234', null, '+60189736328'];

        foreach (array_unique(array_column(self::COLUMNS, 0)) as $table) {
            $cols = array_column(array_filter(self::COLUMNS, fn ($c) => $c[0] === $table), 1);
            foreach ($values as $v) {
                DB::table($table)->insert(array_fill_keys($cols, $v));
            }
        }

        (require base_path('database/migrations/2026_12_14_000001_normalise_phone_numbers.php'))->up();

        foreach (self::COLUMNS as [$table, $col]) {
            $this->assertSame(
                ['+60189736328', '+60189736328', '-', '999999', '1300-88-1234', null, '+60189736328'],
                DB::table($table)->orderBy('id')->pluck($col)->all(),
                "$table.$col"
            );
        }
    }

    public function test_skips_tables_and_columns_that_do_not_exist(): void
    {
        Schema::drop('subcon_staff');
        Schema::table('company', fn (Blueprint $t) => $t->dropColumn('whatsapp'));

        (require base_path('database/migrations/2026_12_14_000001_normalise_phone_numbers.php'))->up();

        $this->assertTrue(true);
    }
}

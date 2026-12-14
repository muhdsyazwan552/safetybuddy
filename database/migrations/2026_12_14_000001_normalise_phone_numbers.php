<?php

use App\Support\Phone;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const COLUMNS = [
        'users' => ['phone'],
        'company' => ['contact', 'whatsapp'],
        'company_staff' => ['contact'],
        'subcon_company' => ['contact'],
        'subcon_staff' => ['contact'],
    ];

    public function up(): void
    {
        foreach (self::COLUMNS as $table => $columns) {
            foreach ($columns as $column) {
                if (! Schema::hasColumn($table, $column)) {
                    continue;
                }

                // Values that are not valid Malaysian numbers (e.g. "-") are left exactly as they are.
                DB::table($table)->whereNotNull($column)->orderBy('id')->chunkById(200, function ($rows) use ($table, $column) {
                    foreach ($rows as $row) {
                        $normalised = Phone::normalize($row->{$column});

                        if ($normalised !== null && $normalised !== $row->{$column}) {
                            DB::table($table)->where('id', $row->id)->update([$column => $normalised]);
                        }
                    }
                });
            }
        }
    }

    public function down(): void
    {
        // Original spellings are not recoverable, and the normalised form is valid for every reader.
    }
};

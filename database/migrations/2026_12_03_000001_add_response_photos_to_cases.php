<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private array $tables = ['non_conformances', 'client_complaints'];

    public function up(): void
    {
        foreach ($this->tables as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->json('response_photos')->nullable();
            });

            // old single-photo replies stay visible; response_photo is left in place but no longer read
            foreach (DB::table($name)->whereNotNull('response_photo')->get(['id', 'response_photo']) as $row) {
                DB::table($name)->where('id', $row->id)->update(['response_photos' => json_encode([$row->response_photo])]);
            }
        }
    }

    public function down(): void
    {
        foreach ($this->tables as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->dropColumn('response_photos');
            });
        }
    }
};

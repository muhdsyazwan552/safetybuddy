<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** How many times the company admin has changed the company name (limited by Company::NAME_CHANGE_LIMIT). */
    public function up(): void
    {
        if (! Schema::hasColumn('company', 'name_changes')) {
            Schema::table('company', function (Blueprint $table) {
                $table->unsignedTinyInteger('name_changes')->default(0)->after('name');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('company', 'name_changes')) {
            Schema::table('company', function (Blueprint $table) {
                $table->dropColumn('name_changes');
            });
        }
    }
};

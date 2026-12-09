<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('company', 'whatsapp')) {
            Schema::table('company', function (Blueprint $table) {
                $table->string('whatsapp', 30)->nullable();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('company', 'whatsapp')) {
            Schema::table('company', function (Blueprint $table) {
                $table->dropColumn('whatsapp');
            });
        }
    }
};

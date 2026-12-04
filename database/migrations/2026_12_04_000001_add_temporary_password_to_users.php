<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('users', 'temp_password')) {
            Schema::table('users', function (Blueprint $table) {
                $table->string('temp_password')->nullable();
                $table->timestamp('temp_password_expires_at')->nullable();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('users', 'temp_password')) {
            Schema::table('users', function (Blueprint $table) {
                $table->dropColumn(['temp_password', 'temp_password_expires_at']);
            });
        }
    }
};

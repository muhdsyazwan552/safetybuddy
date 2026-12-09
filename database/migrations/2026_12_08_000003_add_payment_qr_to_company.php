<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('company', 'payment_qr_path')) {
            Schema::table('company', function (Blueprint $table) {
                $table->string('payment_qr_path')->nullable();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('company', 'payment_qr_path')) {
            Schema::table('company', fn (Blueprint $table) => $table->dropColumn('payment_qr_path'));
        }
    }
};

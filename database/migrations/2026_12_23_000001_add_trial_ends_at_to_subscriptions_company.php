<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** The exact moment a free trial closes. Empty for paid packages and for trials counted in whole days. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('subscriptions_company', function (Blueprint $table) {
            $table->dateTime('trial_ends_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('subscriptions_company', function (Blueprint $table) {
            $table->dropColumn('trial_ends_at');
        });
    }
};

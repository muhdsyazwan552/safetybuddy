<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('subscriptions_company', function (Blueprint $table) {
            $table->boolean('is_trial')->default(false);
            // the registration number a trial was taken with, so a second account cannot take another
            $table->string('trial_registration_no', 100)->nullable()->index();
        });
    }

    public function down(): void
    {
        Schema::table('subscriptions_company', function (Blueprint $table) {
            $table->dropIndex(['trial_registration_no']);
            $table->dropColumn(['is_trial', 'trial_registration_no']);
        });
    }
};

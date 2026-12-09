<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** One trial per phone number replaces the registration-number rule; the column has never been filled. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('subscriptions_company', function (Blueprint $table) {
            $table->renameColumn('trial_registration_no', 'trial_phone');
        });
    }

    public function down(): void
    {
        Schema::table('subscriptions_company', function (Blueprint $table) {
            $table->renameColumn('trial_phone', 'trial_registration_no');
        });
    }
};

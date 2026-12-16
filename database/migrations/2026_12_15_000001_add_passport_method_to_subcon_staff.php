<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * How the Safety Passport was confirmed at registration:
     * self = the worker read and ticked every topic; leader_briefing = the leader briefed the worker and
     * ticked the topics once for a group registration.
     */
    public function up(): void
    {
        if (! Schema::hasColumn('subcon_staff', 'passport_method')) {
            Schema::table('subcon_staff', function (Blueprint $table) {
                $table->string('passport_method', 20)->default('self')->after('is_safetypassport');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('subcon_staff', 'passport_method')) {
            Schema::table('subcon_staff', function (Blueprint $table) {
                $table->dropColumn('passport_method');
            });
        }
    }
};

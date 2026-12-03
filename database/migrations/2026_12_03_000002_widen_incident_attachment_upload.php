<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // an incident can now hold several attachment paths (JSON list), which do not fit in varchar(300)
    public function up(): void
    {
        Schema::table('incident', function (Blueprint $table) {
            $table->text('attachment_upload')->nullable()->change();
        });
    }

    // not reversed: shrinking the column again would cut off saved attachment lists
    public function down(): void
    {
    }
};

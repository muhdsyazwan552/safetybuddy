<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('company', 'bank_name')) {
            Schema::table('company', function (Blueprint $table) {
                $table->string('bank_name', 100)->nullable();
                $table->string('bank_account_no', 50)->nullable();
                $table->string('bank_account_name', 150)->nullable();
                $table->decimal('training_price', 10, 2)->nullable(); // what the provider charges a customer
                $table->text('email_note')->nullable();
            });
        }

        if (! Schema::hasTable('provider_emails')) {
            Schema::create('provider_emails', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('provider_company_id')->index();
                $table->unsignedBigInteger('company_id')->index();
                $table->unsignedBigInteger('subscription_id')->nullable()->index();
                $table->string('type', 20); // guide | receipt
                $table->string('receipt_no', 50)->nullable();
                $table->decimal('amount', 10, 2)->nullable();
                $table->date('payment_date')->nullable();
                $table->string('payment_method', 40)->nullable();
                $table->text('note')->nullable();
                $table->string('sent_to');
                $table->unsignedBigInteger('sent_by')->nullable();
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('provider_emails');
        if (Schema::hasColumn('company', 'bank_name')) {
            Schema::table('company', fn (Blueprint $table) => $table->dropColumn(['bank_name', 'bank_account_no', 'bank_account_name', 'training_price', 'email_note']));
        }
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('password_reset_code_hash')->nullable()->after('verification_code_sent_at');
            $table->timestamp('password_reset_code_expires_at')->nullable()->after('password_reset_code_hash');
            $table->unsignedTinyInteger('password_reset_code_attempts')->default(0)->after('password_reset_code_expires_at');
            $table->timestamp('password_reset_code_sent_at')->nullable()->after('password_reset_code_attempts');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'password_reset_code_hash',
                'password_reset_code_expires_at',
                'password_reset_code_attempts',
                'password_reset_code_sent_at',
            ]);
        });
    }
};

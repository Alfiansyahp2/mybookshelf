<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('currency_rates', function (Blueprint $table) {
            $table->uuid('user_id')->nullable()->after('id');
            $table->foreign('user_id')->references('id')->on('users')->cascadeOnDelete();

            $table->dropUnique(['from_currency', 'to_currency', 'effective_date']);
            $table->index('user_id', 'currency_rates_user_id_idx');
            $table->index(
                ['user_id', 'from_currency', 'to_currency', 'effective_date'],
                'currency_rates_user_pair_effective_idx'
            );
            $table->unique(
                ['user_id', 'from_currency', 'to_currency', 'effective_date'],
                'currency_rates_user_pair_effective_unique'
            );
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement(
                'CREATE UNIQUE INDEX IF NOT EXISTS currency_rates_global_pair_effective_unique '
                .'ON currency_rates (from_currency, to_currency, effective_date) WHERE user_id IS NULL'
            );
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('DROP INDEX IF EXISTS currency_rates_global_pair_effective_unique');
        }

        Schema::table('currency_rates', function (Blueprint $table) {
            $table->dropUnique('currency_rates_user_pair_effective_unique');
            $table->dropIndex('currency_rates_user_pair_effective_idx');
            $table->dropIndex('currency_rates_user_id_idx');
            $table->dropForeign(['user_id']);
            $table->dropColumn('user_id');

            $table->unique(['from_currency', 'to_currency', 'effective_date']);
        });
    }
};

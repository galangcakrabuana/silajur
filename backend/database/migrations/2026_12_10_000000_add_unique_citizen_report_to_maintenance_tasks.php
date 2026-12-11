<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * One citizen report may only produce a single work order. This is the
     * database-level guard behind MaintenanceTaskController::store().
     */
    public function up(): void
    {
        Schema::table('maintenance_tasks', function (Blueprint $table) {
            $table->unique('citizen_report_id');
        });
    }

    public function down(): void
    {
        Schema::table('maintenance_tasks', function (Blueprint $table) {
            $table->dropUnique(['citizen_report_id']);
        });
    }
};

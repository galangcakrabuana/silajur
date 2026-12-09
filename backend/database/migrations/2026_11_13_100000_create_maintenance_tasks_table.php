<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('maintenance_tasks', function (Blueprint $table) {
            $table->id();
            $table->string('work_order_code')->unique();
            $table->foreignId('citizen_report_id')->nullable()->constrained('citizen_reports')->nullOnDelete();
            $table->string('issue');
            $table->string('location');
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->string('category')->default('pothole');
            $table->string('priority')->default('HIGH');
            $table->string('assigned_team')->default('Tim Reaksi Cepat PU');
            $table->string('status')->default('Pending'); // Pending, In progress, Verification Pending, Resolved, Rejected
            $table->text('notes')->nullable();
            $table->string('before_photo')->nullable();
            $table->string('after_photo')->nullable();
            $table->timestamp('started_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('maintenance_tasks');
    }
};

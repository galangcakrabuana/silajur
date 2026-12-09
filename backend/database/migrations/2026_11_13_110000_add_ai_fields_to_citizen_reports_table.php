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
        Schema::table('citizen_reports', function (Blueprint $table) {
            $table->json('ai_detection_results')->nullable()->after('media_path');
            $table->string('ai_predicted_class')->nullable()->after('ai_detection_results');
            $table->float('ai_confidence')->nullable()->after('ai_predicted_class');
            $table->string('severity')->default('HIGH')->after('ai_confidence');
            $table->integer('severity_score')->default(80)->after('severity');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('citizen_reports', function (Blueprint $table) {
            $table->dropColumn([
                'ai_detection_results',
                'ai_predicted_class',
                'ai_confidence',
                'severity',
                'severity_score',
            ]);
        });
    }
};

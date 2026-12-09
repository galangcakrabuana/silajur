<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CitizenReport extends Model
{
    use HasFactory;

    protected $fillable = [
        'tracking_code',
        'location',
        'latitude',
        'longitude',
        'category',
        'description',
        'reporter_name',
        'media_path',
        'ai_detection_results',
        'ai_predicted_class',
        'ai_confidence',
        'severity',
        'severity_score',
        'status',
        'admin_notes',
    ];

    protected $casts = [
        'latitude' => 'float',
        'longitude' => 'float',
        'ai_confidence' => 'float',
        'severity_score' => 'integer',
        'ai_detection_results' => 'array',
    ];
}

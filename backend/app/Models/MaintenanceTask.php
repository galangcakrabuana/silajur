<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class MaintenanceTask extends Model
{
    use HasFactory;

    protected $fillable = [
        'work_order_code',
        'citizen_report_id',
        'issue',
        'location',
        'latitude',
        'longitude',
        'category',
        'priority',
        'assigned_team',
        'status',
        'notes',
        'before_photo',
        'after_photo',
        'started_at',
        'completed_at',
    ];

    protected $casts = [
        'latitude' => 'float',
        'longitude' => 'float',
        'started_at' => 'datetime',
        'completed_at' => 'datetime',
    ];

    public function citizenReport()
    {
        return $this->belongsTo(CitizenReport::class, 'citizen_report_id');
    }
}

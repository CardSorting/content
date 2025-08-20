<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class WebhookEvent extends Model
{
    use HasFactory;

    protected $fillable = [
        'stripe_event_id',
        'event_type',
        'event_data',
        'processing_status',
        'error_message',
        'retry_count',
        'processed_at',
    ];

    protected $casts = [
        'event_data' => 'array',
        'processed_at' => 'datetime',
    ];

    public function markAsProcessed()
    {
        $this->update([
            'processing_status' => 'processed',
            'processed_at' => now(),
        ]);
    }

    public function markAsFailed($errorMessage)
    {
        $this->update([
            'processing_status' => 'failed',
            'error_message' => $errorMessage,
            'retry_count' => $this->retry_count + 1,
        ]);
    }

    public function canRetry()
    {
        return $this->retry_count < 3 && $this->processing_status === 'failed';
    }

    public function scopePending($query)
    {
        return $query->where('processing_status', 'pending');
    }

    public function scopeFailed($query)
    {
        return $query->where('processing_status', 'failed');
    }

    public function scopeProcessed($query)
    {
        return $query->where('processing_status', 'processed');
    }
}

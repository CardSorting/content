<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ContentRecommendation extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'content_id',
        'recommendation_type',
        'confidence_score',
        'recommendation_reasons',
        'algorithm_metadata',
        'is_dismissed',
        'recommended_at',
        'expires_at',
    ];

    protected $casts = [
        'recommendation_reasons' => 'array',
        'algorithm_metadata' => 'array',
        'is_dismissed' => 'boolean',
        'confidence_score' => 'float',
        'recommended_at' => 'datetime',
        'expires_at' => 'datetime',
    ];

    // Recommendation types
    const TYPE_COLLABORATIVE = 'collaborative';
    const TYPE_CONTENT_BASED = 'content_based';
    const TYPE_TRENDING = 'trending';
    const TYPE_SIMILAR_USERS = 'similar_users';

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function content(): BelongsTo
    {
        return $this->belongsTo(Content::class);
    }

    public function scopeActive($query)
    {
        return $query->where('expires_at', '>', now())
            ->where('is_dismissed', false);
    }

    public function scopeExpired($query)
    {
        return $query->where('expires_at', '<=', now());
    }

    public function scopeDismissed($query)
    {
        return $query->where('is_dismissed', true);
    }

    public function scopeByType($query, $type)
    {
        return $query->where('recommendation_type', $type);
    }

    public function scopeHighConfidence($query, $threshold = 0.7)
    {
        return $query->where('confidence_score', '>=', $threshold);
    }

    public function isExpired(): bool
    {
        return $this->expires_at->isPast();
    }

    public function isDismissed(): bool
    {
        return $this->is_dismissed;
    }

    public function isActive(): bool
    {
        return !$this->isExpired() && !$this->isDismissed();
    }
}

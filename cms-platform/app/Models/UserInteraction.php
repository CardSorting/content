<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserInteraction extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'content_id',
        'interaction_type',
        'interaction_data',
        'duration_seconds',
        'engagement_score',
        'interacted_at',
    ];

    protected $casts = [
        'interaction_data' => 'array',
        'interacted_at' => 'datetime',
        'engagement_score' => 'float',
    ];

    // Interaction types
    const TYPE_VIEW = 'view';
    const TYPE_LIKE = 'like';
    const TYPE_SHARE = 'share';
    const TYPE_PURCHASE = 'purchase';
    const TYPE_DOWNLOAD = 'download';
    const TYPE_COMMENT = 'comment';
    const TYPE_BOOKMARK = 'bookmark';
    const TYPE_RATE = 'rate';

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function content(): BelongsTo
    {
        return $this->belongsTo(Content::class);
    }

    // Calculate engagement score based on interaction type and data
    public function calculateEngagementScore(): float
    {
        $baseScores = [
            self::TYPE_VIEW => 1.0,
            self::TYPE_LIKE => 2.0,
            self::TYPE_SHARE => 3.0,
            self::TYPE_COMMENT => 2.5,
            self::TYPE_BOOKMARK => 2.2,
            self::TYPE_RATE => 2.8,
            self::TYPE_PURCHASE => 5.0,
            self::TYPE_DOWNLOAD => 4.0,
        ];

        $baseScore = $baseScores[$this->interaction_type] ?? 1.0;

        // Adjust score based on duration for views
        if ($this->interaction_type === self::TYPE_VIEW && $this->duration_seconds) {
            $durationMultiplier = min($this->duration_seconds / 60, 5.0); // Max 5x for 1+ minute
            $baseScore *= $durationMultiplier;
        }

        // Adjust score based on rating value
        if ($this->interaction_type === self::TYPE_RATE && isset($this->interaction_data['rating'])) {
            $rating = $this->interaction_data['rating'];
            $baseScore *= ($rating / 5.0); // Scale by rating out of 5
        }

        return round($baseScore, 4);
    }

    public function updateEngagementScore(): void
    {
        $this->update(['engagement_score' => $this->calculateEngagementScore()]);
    }

    // Scopes
    public function scopeForUser($query, $userId)
    {
        return $query->where('user_id', $userId);
    }

    public function scopeForContent($query, $contentId)
    {
        return $query->where('content_id', $contentId);
    }

    public function scopeOfType($query, $type)
    {
        return $query->where('interaction_type', $type);
    }

    public function scopeRecent($query, $days = 30)
    {
        return $query->where('interacted_at', '>=', now()->subDays($days));
    }

    public function scopeHighEngagement($query, $threshold = 2.0)
    {
        return $query->where('engagement_score', '>=', $threshold);
    }
}

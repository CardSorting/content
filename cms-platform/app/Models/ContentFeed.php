<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ContentFeed extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'feed_type',
        'content_ids',
        'algorithm_data',
        'relevance_score',
        'generated_at',
        'expires_at',
    ];

    protected $casts = [
        'content_ids' => 'array',
        'algorithm_data' => 'array',
        'relevance_score' => 'float',
        'generated_at' => 'datetime',
        'expires_at' => 'datetime',
    ];

    // Feed types
    const TYPE_PERSONALIZED = 'personalized';
    const TYPE_TRENDING = 'trending';
    const TYPE_FOLLOWING = 'following';
    const TYPE_CATEGORY = 'category';

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function getContentItems()
    {
        if (empty($this->content_ids)) {
            return collect();
        }

        return Content::whereIn('id', $this->content_ids)
            ->where('status', 'published')
            ->with(['creator', 'tags'])
            ->get()
            ->sortBy(function ($content) {
                return array_search($content->id, $this->content_ids);
            });
    }

    public function scopeActive($query)
    {
        return $query->where('expires_at', '>', now());
    }

    public function scopeExpired($query)
    {
        return $query->where('expires_at', '<=', now());
    }

    public function scopeByType($query, $type)
    {
        return $query->where('feed_type', $type);
    }

    public function isExpired(): bool
    {
        return $this->expires_at->isPast();
    }

    public function isActive(): bool
    {
        return !$this->isExpired();
    }
}

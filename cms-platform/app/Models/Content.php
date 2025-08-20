<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Content extends Model
{
    use HasFactory;

    protected $table = 'content';

    protected $fillable = [
        'user_id',
        'title',
        'description',
        'body',
        'type',
        'access_level',
        'price',
        'media_url',
        'thumbnail_url',
        'metadata',
        'status',
        'published_at',
    ];

    protected function casts(): array
    {
        return [
            'metadata' => 'json',
            'published_at' => 'datetime',
            'price' => 'decimal:2',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function purchases(): HasMany
    {
        return $this->hasMany(Purchase::class);
    }

    public function interactions(): HasMany
    {
        return $this->hasMany(UserInteraction::class);
    }

    public function tags(): BelongsToMany
    {
        return $this->belongsToMany(ContentTag::class, 'content_tag')
            ->withPivot('relevance_score')
            ->withTimestamps()
            ->orderByPivot('relevance_score', 'desc');
    }

    public function recommendations(): HasMany
    {
        return $this->hasMany(ContentRecommendation::class);
    }

    public function scopePublished($query)
    {
        return $query->where('status', 'published');
    }

    public function scopeFree($query)
    {
        return $query->where('access_level', 'free');
    }

    public function scopePremium($query)
    {
        return $query->where('access_level', 'premium');
    }

    public function scopePpv($query)
    {
        return $query->where('access_level', 'ppv');
    }

    public function isPaid(): bool
    {
        return in_array($this->access_level, ['premium', 'ppv']);
    }

    public function getFormattedPriceAttribute(): string
    {
        return $this->price ? '$' . number_format($this->price, 2) : 'Free';
    }
}

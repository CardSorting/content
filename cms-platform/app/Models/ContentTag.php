<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Str;

class ContentTag extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'slug',
        'description',
        'category',
        'color',
        'content_count',
        'is_featured',
    ];

    protected $casts = [
        'is_featured' => 'boolean',
        'content_count' => 'integer',
    ];

    // Tag categories
    const CATEGORY_TOPIC = 'topic';
    const CATEGORY_GENRE = 'genre';
    const CATEGORY_DIFFICULTY = 'difficulty';
    const CATEGORY_FORMAT = 'format';
    const CATEGORY_DURATION = 'duration';

    protected static function boot()
    {
        parent::boot();
        
        static::creating(function ($tag) {
            if (!$tag->slug) {
                $tag->slug = Str::slug($tag->name);
            }
        });

        static::updating(function ($tag) {
            if ($tag->isDirty('name') && !$tag->isDirty('slug')) {
                $tag->slug = Str::slug($tag->name);
            }
        });
    }

    public function contents(): BelongsToMany
    {
        return $this->belongsToMany(Content::class, 'content_tag')
            ->withPivot('relevance_score')
            ->withTimestamps()
            ->orderByPivot('relevance_score', 'desc');
    }

    // Update cached content count
    public function updateContentCount(): void
    {
        $this->update([
            'content_count' => $this->contents()->count()
        ]);
    }

    // Get trending tags based on recent content activity
    public static function getTrendingTags($limit = 10)
    {
        return static::join('content_tag', 'content_tags.id', '=', 'content_tag.content_tag_id')
            ->join('contents', 'content_tag.content_id', '=', 'contents.id')
            ->join('user_interactions', 'contents.id', '=', 'user_interactions.content_id')
            ->where('user_interactions.interacted_at', '>=', now()->subDays(7))
            ->selectRaw('content_tags.*, COUNT(user_interactions.id) as interaction_count')
            ->groupBy('content_tags.id')
            ->orderByDesc('interaction_count')
            ->limit($limit)
            ->get();
    }

    // Get related tags based on content overlap
    public function getRelatedTags($limit = 5)
    {
        return static::whereHas('contents', function ($query) {
                $query->whereIn('contents.id', $this->contents()->pluck('contents.id'));
            })
            ->where('id', '!=', $this->id)
            ->withCount('contents')
            ->orderByDesc('contents_count')
            ->limit($limit)
            ->get();
    }

    // Scopes
    public function scopeFeatured($query)
    {
        return $query->where('is_featured', true);
    }

    public function scopeByCategory($query, $category)
    {
        return $query->where('category', $category);
    }

    public function scopePopular($query, $minCount = 5)
    {
        return $query->where('content_count', '>=', $minCount)
            ->orderByDesc('content_count');
    }

    public function scopeSearch($query, $term)
    {
        return $query->where('name', 'like', "%{$term}%")
            ->orWhere('description', 'like', "%{$term}%");
    }
}

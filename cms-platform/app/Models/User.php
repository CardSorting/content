<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Cashier\Billable;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable, Billable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'role',
        'creator_handle',
        'bio',
        'avatar_url',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function content(): HasMany
    {
        return $this->hasMany(Content::class, 'user_id');
    }

    public function interactions(): HasMany
    {
        return $this->hasMany(UserInteraction::class);
    }

    public function recommendations(): HasMany
    {
        return $this->hasMany(ContentRecommendation::class);
    }

    public function contentFeeds(): HasMany
    {
        return $this->hasMany(ContentFeed::class);
    }

    public function subscriptionPlans(): HasMany
    {
        return $this->hasMany(SubscriptionPlan::class, 'creator_id');
    }

    public function purchases(): HasMany
    {
        return $this->hasMany(Purchase::class);
    }

    public function userSubscriptions(): HasMany
    {
        return $this->hasMany(UserSubscription::class);
    }

    public function activeSubscriptions(): HasMany
    {
        return $this->userSubscriptions()->where('status', 'active');
    }

    public function mediaFiles(): HasMany
    {
        return $this->hasMany(MediaFile::class);
    }

    public function isCreator(): bool
    {
        return in_array($this->role, ['creator', 'admin']);
    }

    public function canAccessContent(Content $content): bool
    {
        if ($content->access_level === 'free') {
            return true;
        }

        if ($content->user_id === $this->id) {
            return true;
        }

        if ($content->access_level === 'ppv') {
            return $this->purchases()->where('content_id', $content->id)
                        ->where('status', 'completed')->exists();
        }

        if ($content->access_level === 'premium') {
            return $this->activeSubscriptions()
                        ->whereHas('subscriptionPlan', function ($query) use ($content) {
                            $query->where('creator_id', $content->user_id);
                        })->exists();
        }

        return false;
    }
}

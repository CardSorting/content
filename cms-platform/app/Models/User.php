<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable;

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
        return $this->hasMany(Content::class, 'creator_id');
    }

    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class, 'creator_id');
    }

    public function purchases(): HasMany
    {
        return $this->hasMany(Purchase::class);
    }

    public function activeSubscriptions(): BelongsToMany
    {
        return $this->belongsToMany(Subscription::class, 'user_subscriptions')
                    ->withPivot('status', 'current_period_start', 'current_period_end')
                    ->wherePivot('status', 'active');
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

        if ($content->creator_id === $this->id) {
            return true;
        }

        if ($content->access_level === 'ppv') {
            return $this->purchases()->where('content_id', $content->id)
                        ->where('status', 'completed')->exists();
        }

        if ($content->access_level === 'premium') {
            return $this->activeSubscriptions()
                        ->where('creator_id', $content->creator_id)->exists();
        }

        return false;
    }
}

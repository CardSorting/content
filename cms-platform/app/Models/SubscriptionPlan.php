<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SubscriptionPlan extends Model
{
    use HasFactory;

    protected $fillable = [
        'creator_id',
        'name',
        'description',
        'price',
        'billing_cycle',
        'stripe_price_id',
        'features',
        'active',
        'trial_days',
    ];

    protected $casts = [
        'features' => 'array',
        'active' => 'boolean',
        'price' => 'decimal:2',
    ];

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'creator_id');
    }

    public function userSubscriptions(): HasMany
    {
        return $this->hasMany(UserSubscription::class);
    }

    public function activeUserSubscriptions(): HasMany
    {
        return $this->userSubscriptions()->where('status', 'active');
    }

    public function scopeActive($query)
    {
        return $query->where('active', true);
    }

    public function getFormattedPriceAttribute(): string
    {
        return number_format($this->price, 2);
    }
}
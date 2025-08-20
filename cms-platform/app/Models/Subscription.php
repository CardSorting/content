<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Subscription extends Model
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

    protected function casts(): array
    {
        return [
            'features' => 'json',
            'active' => 'boolean',
            'price' => 'decimal:2',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'creator_id');
    }

    public function subscribers(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'user_subscriptions')
                    ->withPivot('status', 'current_period_start', 'current_period_end')
                    ->withTimestamps();
    }

    public function activeSubscribers(): BelongsToMany
    {
        return $this->subscribers()->wherePivot('status', 'active');
    }

    public function getFormattedPriceAttribute(): string
    {
        return '$' . number_format($this->price, 2) . '/' . $this->billing_cycle;
    }
}

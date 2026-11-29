<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CurrencyRate extends Model
{
    /** @use HasFactory<Factory<static>> */
    use HasFactory, HasUuids;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'id',
        'user_id',
        'from_currency',
        'to_currency',
        'rate',
        'effective_date',
        'expires_at',
        'is_active',
    ];

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'rate' => 'decimal:6',
        'effective_date' => 'datetime',
        'expires_at' => 'datetime',
        'is_active' => 'boolean',
    ];

    /**
     * Scope to get active rates.
     *
     * @param  Builder<static>  $query
     * @return Builder<static>
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true)
            ->where('effective_date', '<=', now())
            ->where(function ($q) {
                $q->where('expires_at', '>', now())
                    ->orWhereNull('expires_at');
            });
    }

    /**
     * Scope to filter by currency pair.
     *
     * @param  Builder<static>  $query
     * @return Builder<static>
     */
    public function scopeForPair(Builder $query, string $fromCurrency, string $toCurrency = 'IDR'): Builder
    {
        return $query->where('from_currency', strtoupper($fromCurrency))
            ->where('to_currency', strtoupper($toCurrency));
    }

    /**
     * Scope rates strictly owned by a specific user.
     *
     * @param  Builder<static>  $query
     * @return Builder<static>
     */
    public function scopeOwnedBy(Builder $query, string $userId): Builder
    {
        return $query->where('user_id', $userId);
    }

    /**
     * Scope system-wide global rates (managed via CLI/admin).
     *
     * @param  Builder<static>  $query
     * @return Builder<static>
     */
    public function scopeGlobal(Builder $query): Builder
    {
        return $query->whereNull('user_id');
    }

    /**
     * Scope rates visible to a user: their personal overrides plus global defaults.
     *
     * @param  Builder<static>  $query
     * @return Builder<static>
     */
    public function scopeVisibleTo(Builder $query, ?string $userId): Builder
    {
        if ($userId === null) {
            return $query->whereNull('user_id');
        }

        return $query->where(function (Builder $q) use ($userId): void {
            $q->where('user_id', $userId)
                ->orWhereNull('user_id');
        });
    }

    /**
     * Prioritize user-specific custom rates ahead of global fallback rates.
     *
     * @param  Builder<static>  $query
     * @return Builder<static>
     */
    public function scopePrioritizeUser(Builder $query, ?string $userId): Builder
    {
        if ($userId === null) {
            return $query;
        }

        return $query->orderByRaw('CASE WHEN user_id IS NOT NULL THEN 0 ELSE 1 END');
    }

    /**
     * Get the latest rate for a currency pair.
     *
     * @deprecated Use CurrencyRateService::getRate() or CurrencyRateService::resolveIdrRateWithFallback() instead.
     */
    public static function getLatestRate(string $fromCurrency, string $toCurrency = 'IDR', ?string $userId = null): ?self
    {
        return static::active()
            ->forPair($fromCurrency, $toCurrency)
            ->visibleTo($userId)
            ->prioritizeUser($userId)
            ->orderBy('effective_date', 'desc')
            ->first();
    }

    /**
     * Convert amount from one currency to another.
     *
     * @deprecated Use CurrencyRateService::convertAmount() or CurrencyRateService::convertToIdrWithFallback() instead.
     */
    public static function convert(float $amount, string $fromCurrency, string $toCurrency = 'IDR', ?string $userId = null): float
    {
        if ($fromCurrency === $toCurrency) {
            return $amount;
        }

        $rate = static::getLatestRate($fromCurrency, $toCurrency, $userId);

        if (! $rate) {
            // If no rate found, return 0 or throw exception
            return 0;
        }

        return $amount * (float) $rate->rate;
    }

    /**
     * Get formatted rate.
     */
    public function getFormattedRateAttribute(): string
    {
        return '1 '.$this->from_currency.' = '.number_format((float) $this->rate, 4, ',', '.').' '.$this->to_currency;
    }

    /**
     * Check if rate is expired.
     */
    public function isExpired(): bool
    {
        return $this->expires_at && $this->expires_at->isPast();
    }

    /**
     * Check if rate is currently valid.
     */
    public function isValid(): bool
    {
        return $this->is_active &&
               $this->effective_date->isPast() &&
               ! $this->isExpired();
    }
}

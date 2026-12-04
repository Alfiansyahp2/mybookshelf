<?php

namespace App\Services\Accounting;

use App\Models\CurrencyRate;
use Exception;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class CurrencyRateService
{
    /**
     * Conservative fallback conversion rates to IDR when no active DB rate row exists.
     */
    private const FALLBACK_RATES_TO_IDR = [
        'USD' => 15000.0,
        'EUR' => 16500.0,
        'GBP' => 19000.0,
        'JPY' => 100.0,
        'SGD' => 11000.0,
        'AUD' => 10000.0,
    ];

    /**
     * Get current exchange rate between two currencies.
     */
    public function getRate(string $fromCurrency, string $toCurrency = 'IDR', ?string $userId = null): ?CurrencyRate
    {
        // Normalize currency codes
        $fromCurrency = strtoupper($fromCurrency);
        $toCurrency = strtoupper($toCurrency);

        // If same currency, return 1:1 rate
        if ($fromCurrency === $toCurrency) {
            return new CurrencyRate([
                'from_currency' => $fromCurrency,
                'to_currency' => $toCurrency,
                'rate' => 1.0,
                'effective_date' => now(),
            ]);
        }

        return CurrencyRate::active()
            ->forPair($fromCurrency, $toCurrency)
            ->visibleTo($userId)
            ->prioritizeUser($userId)
            ->orderBy('effective_date', 'desc')
            ->first();
    }

    /**
     * Set or update exchange rate within either a user's personal scope or global system scope (null).
     *
     * @param  array<string, mixed>  $options
     */
    public function setRate(
        string $fromCurrency,
        string $toCurrency,
        float $rate,
        array $options = [],
        ?string $userId = null
    ): CurrencyRate {
        // Normalize currency codes
        $fromCurrency = strtoupper($fromCurrency);
        $toCurrency = strtoupper($toCurrency);

        if ($fromCurrency !== $toCurrency && ! ($options['force'] ?? false)) {
            $scopeQuery = CurrencyRate::active()
                ->forPair($fromCurrency, $toCurrency)
                ->orderBy('effective_date', 'desc');

            $existingRate = $userId !== null
                ? $scopeQuery->ownedBy($userId)->first()
                : $scopeQuery->global()->first();

            // Update only within the same ownership scope so custom updates never alter global/other-tenant rates
            if ($existingRate && $existingRate->effective_date->isToday()) {
                $existingRate->update([
                    'rate' => $rate,
                    'expires_at' => $options['expires_at'] ?? null,
                    'is_active' => true,
                ]);

                return $existingRate->fresh();
            }
        }

        // Create new rate
        return CurrencyRate::create([
            'id' => Str::uuid()->toString(),
            'user_id' => $userId,
            'from_currency' => $fromCurrency,
            'to_currency' => $toCurrency,
            'rate' => $rate,
            'effective_date' => $options['effective_date'] ?? now(),
            'expires_at' => $options['expires_at'] ?? null,
            'is_active' => true,
        ]);
    }

    /**
     * Convert amount from one currency to another.
     *
     * @return array<string, mixed>
     */
    public function convertAmount(
        float $amount,
        string $fromCurrency,
        string $toCurrency = 'IDR',
        ?string $userId = null
    ): array {
        // Normalize currency codes
        $fromCurrency = strtoupper($fromCurrency);
        $toCurrency = strtoupper($toCurrency);

        // If same currency, no conversion needed
        if ($fromCurrency === $toCurrency) {
            return [
                'original_amount' => $amount,
                'converted_amount' => $amount,
                'from_currency' => $fromCurrency,
                'to_currency' => $toCurrency,
                'rate' => 1.0,
                'converted_at' => now(),
            ];
        }

        // Get exchange rate
        $rate = $this->getRate($fromCurrency, $toCurrency, $userId);

        if (! $rate) {
            throw new Exception("No exchange rate found for {$fromCurrency} to {$toCurrency}");
        }

        $convertedAmount = $amount * (float) $rate->rate;

        return [
            'original_amount' => $amount,
            'converted_amount' => round($convertedAmount, 2),
            'from_currency' => $fromCurrency,
            'to_currency' => $toCurrency,
            'rate' => (float) $rate->rate,
            'rate_date' => $rate->effective_date,
            'converted_at' => now(),
        ];
    }

    /**
     * Get all active rates visible to the user (personal overrides prioritized over global rates).
     *
     * @return list<array<string, mixed>>
     */
    public function getAllActiveRates(?string $userId = null): array
    {
        $rates = CurrencyRate::active()
            ->visibleTo($userId)
            ->orderBy('from_currency')
            ->prioritizeUser($userId)
            ->orderBy('effective_date', 'desc')
            ->get()
            ->groupBy(fn (CurrencyRate $rate): string => $rate->from_currency.':'.$rate->to_currency);

        $result = [];
        foreach ($rates as $currencyRates) {
            $latestRate = $currencyRates->first();
            $result[] = [
                'from_currency' => $latestRate->from_currency,
                'to_currency' => $latestRate->to_currency,
                'rate' => $latestRate->rate,
                'effective_date' => $latestRate->effective_date->format('Y-m-d H:i:s'),
                'formatted' => $latestRate->formatted_rate,
                'is_custom' => $latestRate->user_id !== null,
            ];
        }

        return $result;
    }

    /**
     * Sync live currency rates from external provider or safe fallback rates into global scope.
     *
     * @return list<array<string, mixed>>
     */
    public function syncLiveRates(): array
    {
        $liveRates = self::FALLBACK_RATES_TO_IDR;
        $endpoint = config('services.currency.endpoint');

        if (is_string($endpoint) && $endpoint !== '') {
            try {
                $response = Http::timeout(8)->get($endpoint);
                if ($response->successful()) {
                    $ratesFromApi = $response->json('rates');
                    if (is_array($ratesFromApi)) {
                        foreach (array_keys(self::FALLBACK_RATES_TO_IDR) as $currency) {
                            if (isset($ratesFromApi[$currency]) && is_numeric($ratesFromApi[$currency]) && (float) $ratesFromApi[$currency] > 0) {
                                // Handle standard IDR base or foreign->IDR inverse safely
                                $rawRate = (float) $ratesFromApi[$currency];
                                $liveRates[$currency] = $rawRate < 1 ? round(1 / $rawRate, 4) : $rawRate;
                            }
                        }
                    }
                }
            } catch (Exception) {
                // Keep fallback rates when external provider is unreachable
            }
        }

        $syncedRates = [];

        foreach ($liveRates as $currency => $resolvedRate) {
            try {
                $rate = $this->setRate($currency, 'IDR', (float) $resolvedRate, [
                    'effective_date' => now(),
                    'expires_at' => now()->endOfDay(),
                ], null);

                $syncedRates[] = [
                    'currency' => $currency,
                    'rate' => $rate->rate,
                    'status' => 'synced',
                ];
            } catch (Exception $e) {
                Log::warning('CurrencyRateService::syncLiveRates failed for currency', [
                    'currency' => $currency,
                    'message' => $e->getMessage(),
                ]);

                $syncedRates[] = [
                    'currency' => $currency,
                    'rate' => null,
                    'status' => 'failed',
                    'error' => 'Failed to sync currency rate',
                ];
            }
        }

        return $syncedRates;
    }

    /**
     * Get historical rates for a currency pair visible to a user.
     *
     * @return list<array<string, mixed>>
     */
    public function getHistoricalRates(
        string $fromCurrency,
        string $toCurrency = 'IDR',
        ?string $date = null,
        ?string $userId = null
    ): array {
        // Normalize currency codes
        $fromCurrency = strtoupper($fromCurrency);
        $toCurrency = strtoupper($toCurrency);

        $query = CurrencyRate::forPair($fromCurrency, $toCurrency)
            ->visibleTo($userId);

        if ($date) {
            $query->whereDate('effective_date', '<=', $date);
        }

        $rates = $query->prioritizeUser($userId)
            ->orderBy('effective_date', 'desc')
            ->limit(30)
            ->get();

        return $rates->map(function (CurrencyRate $rate): array {
            return [
                'rate' => $rate->rate,
                'effective_date' => $rate->effective_date->format('Y-m-d H:i:s'),
                'is_active' => $rate->is_active,
                'is_custom' => $rate->user_id !== null,
            ];
        })->toArray();
    }

    /**
     * Deactivate old rates within the owner's scope (never modifies global or other-tenant rows for a user call).
     */
    public function deactivateOldRates(int $daysToKeep = 30, ?string $userId = null): int
    {
        $cutoffDate = now()->subDays($daysToKeep);

        $query = $userId !== null
            ? CurrencyRate::ownedBy($userId)
            : CurrencyRate::global();

        return $query->where('effective_date', '<', $cutoffDate)
            ->where('is_active', true)
            ->update(['is_active' => false]);
    }

    /**
     * Get rate for a specific date visible to a user.
     */
    public function getRateForDate(
        string $fromCurrency,
        string $toCurrency,
        string $date,
        ?string $userId = null
    ): ?CurrencyRate {
        // Normalize currency codes
        $fromCurrency = strtoupper($fromCurrency);
        $toCurrency = strtoupper($toCurrency);

        // If same currency, return 1:1 rate
        if ($fromCurrency === $toCurrency) {
            return new CurrencyRate([
                'from_currency' => $fromCurrency,
                'to_currency' => $toCurrency,
                'rate' => 1.0,
                'effective_date' => $date,
            ]);
        }

        return CurrencyRate::forPair($fromCurrency, $toCurrency)
            ->visibleTo($userId)
            ->where('effective_date', '<=', $date)
            ->where(function ($q) use ($date) {
                $q->where('expires_at', '>=', $date)
                    ->orWhereNull('expires_at');
            })
            ->prioritizeUser($userId)
            ->orderBy('effective_date', 'desc')
            ->first();
    }

    /**
     * Bulk create or update rates inside the caller's ownership scope.
     *
     * @param  list<array{from_currency: string, to_currency?: string, rate: float|int, options?: array<string, mixed>}>  $ratesData
     * @return list<array<string, mixed>>
     */
    public function bulkUpsertRates(array $ratesData, ?string $userId = null): array
    {
        $results = [];

        foreach ($ratesData as $rateData) {
            try {
                $rate = $this->setRate(
                    $rateData['from_currency'],
                    $rateData['to_currency'] ?? 'IDR',
                    $rateData['rate'],
                    $rateData['options'] ?? [],
                    $userId
                );

                $results[] = [
                    'from_currency' => $rateData['from_currency'],
                    'to_currency' => $rateData['to_currency'] ?? 'IDR',
                    'status' => 'success',
                    'rate' => $rate->rate,
                ];
            } catch (Exception $e) {
                Log::warning('CurrencyRateService::bulkUpsertRates failed for entry', [
                    'user_id' => $userId,
                    'from_currency' => $rateData['from_currency'],
                    'to_currency' => $rateData['to_currency'] ?? 'IDR',
                    'message' => $e->getMessage(),
                ]);

                $results[] = [
                    'from_currency' => $rateData['from_currency'],
                    'to_currency' => $rateData['to_currency'] ?? 'IDR',
                    'status' => 'failed',
                    'error' => 'Failed to upsert currency rate',
                ];
            }
        }

        return $results;
    }

    /**
     * Get supported currencies list.
     *
     * @return list<array{code: string, name: string, symbol: string}>
     */
    public function getSupportedCurrencies(): array
    {
        return [
            ['code' => 'IDR', 'name' => 'Indonesian Rupiah', 'symbol' => 'Rp'],
            ['code' => 'USD', 'name' => 'US Dollar', 'symbol' => '$'],
            ['code' => 'EUR', 'name' => 'Euro', 'symbol' => '€'],
            ['code' => 'GBP', 'name' => 'British Pound', 'symbol' => '£'],
            ['code' => 'JPY', 'name' => 'Japanese Yen', 'symbol' => '¥'],
            ['code' => 'SGD', 'name' => 'Singapore Dollar', 'symbol' => 'S$'],
            ['code' => 'AUD', 'name' => 'Australian Dollar', 'symbol' => 'A$'],
            ['code' => 'CNY', 'name' => 'Chinese Yuan', 'symbol' => '¥'],
            ['code' => 'MYR', 'name' => 'Malaysian Ringgit', 'symbol' => 'RM'],
            ['code' => 'THB', 'name' => 'Thai Baht', 'symbol' => '฿'],
        ];
    }

    /**
     * Validate currency code.
     */
    public function isValidCurrency(string $currencyCode): bool
    {
        $supportedCurrencies = collect($this->getSupportedCurrencies())->pluck('code')->toArray();

        return in_array(strtoupper($currencyCode), $supportedCurrencies);
    }

    /**
     * Resolve the multiplier rate into base currency (IDR), preferring active DB rates
     * and falling back to safe defaults when a pair rate has not been seeded yet.
     */
    public function resolveIdrRateWithFallback(string $fromCurrency, ?string $userId = null): float
    {
        $code = strtoupper(trim($fromCurrency ?: 'IDR'));
        if ($code === 'IDR') {
            return 1.0;
        }

        $rate = $this->getRate($code, 'IDR', $userId);
        if ($rate && (float) $rate->rate > 0) {
            return (float) $rate->rate;
        }

        if (array_key_exists($code, self::FALLBACK_RATES_TO_IDR)) {
            return self::FALLBACK_RATES_TO_IDR[$code];
        }

        Log::warning('CurrencyRateService::resolveIdrRateWithFallback missing rate', [
            'currency' => $code,
            'user_id' => $userId,
        ]);

        throw ValidationException::withMessages([
            'currency' => ["No active exchange rate found for {$code} to IDR."],
        ]);
    }

    /**
     * Convert an amount into base currency (IDR), preferring active DB rates
     * and falling back to safe defaults when a pair rate has not been seeded yet.
     */
    public function convertToIdrWithFallback(float $amount, string $fromCurrency, ?string $userId = null): float
    {
        $code = strtoupper(trim($fromCurrency ?: 'IDR'));
        if ($code === 'IDR' || $amount == 0.0) {
            return $amount;
        }

        return $amount * $this->resolveIdrRateWithFallback($code, $userId);
    }

    /**
     * Get currency info by code.
     *
     * @return array{code: string, name: string, symbol: string}|null
     */
    public function getCurrencyInfo(string $currencyCode): ?array
    {
        $currencies = collect($this->getSupportedCurrencies());

        return $currencies->firstWhere('code', strtoupper($currencyCode));
    }
}

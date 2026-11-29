import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@shared/api/queryKeys";
import { useAuthUser } from "@shared/hooks/useAuthSession";
import { currencyApi } from "../api/accounting.api";

// Get all currency rates
export function useCurrencyRates() {
    const { data: authData } = useAuthUser();
    const isAuthenticated = !!authData?.user;

    return useQuery({
        queryKey: queryKeys.accounting.currencyRates(),
        queryFn: () => currencyApi.getRates(),
        enabled: isAuthenticated,
        staleTime: 1000 * 60 * 60, // 1 hour
    });
}

// Get specific rate
export function useCurrencyRate(fromCurrency: string, toCurrency?: string) {
    const { data: authData } = useAuthUser();
    const isAuthenticated = !!authData?.user;

    return useQuery({
        queryKey: queryKeys.accounting.currencyRate(fromCurrency, toCurrency),
        queryFn: () => currencyApi.getRate(fromCurrency, toCurrency),
        enabled: isAuthenticated && !!fromCurrency,
        staleTime: 1000 * 60 * 60, // 1 hour
    });
}

// Set currency rate
export function useSetCurrencyRate() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: {
            from_currency: string;
            to_currency?: string;
            rate: number;
            effective_date?: string;
            expires_at?: string;
        }) => currencyApi.setRate(data),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: queryKeys.accounting.currencyRates(),
            });
        },
    });
}

// Convert amount between currencies
export function useCurrencyConvert() {
    return useMutation({
        mutationFn: ({
            amount,
            fromCurrency,
            toCurrency,
        }: {
            amount: number;
            fromCurrency: string;
            toCurrency?: string;
        }) => currencyApi.convert(amount, fromCurrency, toCurrency),
    });
}

// Sync live rates
export function useSyncCurrencyRates() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => currencyApi.syncRates(),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: queryKeys.accounting.currencyRates(),
            });
        },
    });
}

// Get historical rates
export function useHistoricalCurrencyRates(
    fromCurrency: string,
    toCurrency?: string,
    date?: string,
) {
    const { data: authData } = useAuthUser();
    const isAuthenticated = !!authData?.user;

    return useQuery({
        queryKey: queryKeys.accounting.currencyHistorical(
            fromCurrency,
            toCurrency,
            date,
        ),
        queryFn: () =>
            currencyApi.getHistoricalRates(fromCurrency, toCurrency, date),
        enabled: isAuthenticated && !!fromCurrency,
        staleTime: 1000 * 60 * 60 * 24, // 24 hours
    });
}

// Bulk upsert rates
export function useBulkUpsertCurrencyRates() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (
            rates: Array<{
                from_currency: string;
                to_currency?: string;
                rate: number;
            }>,
        ) => currencyApi.bulkUpsertRates(rates),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: queryKeys.accounting.currencyRates(),
            });
        },
    });
}

// Get supported currencies
export function useSupportedCurrencies() {
    const { data: authData } = useAuthUser();
    const isAuthenticated = !!authData?.user;

    return useQuery({
        queryKey: queryKeys.accounting.supportedCurrencies(),
        queryFn: () => currencyApi.getSupportedCurrencies(),
        enabled: isAuthenticated,
        staleTime: 1000 * 60 * 60 * 24, // 24 hours
    });
}

// Validate currency code
export function useValidateCurrency() {
    return useMutation({
        mutationFn: (currencyCode: string) =>
            currencyApi.validateCurrency(currencyCode),
    });
}

// Get currency info
export function useCurrencyInfo(currencyCode: string) {
    const { data: authData } = useAuthUser();
    const isAuthenticated = !!authData?.user;

    return useQuery({
        queryKey: queryKeys.accounting.currencyInfo(currencyCode),
        queryFn: () => currencyApi.getCurrencyInfo(currencyCode),
        enabled: isAuthenticated && !!currencyCode,
        staleTime: 1000 * 60 * 60 * 24, // 24 hours
    });
}

// Deactivate old rates
export function useDeactivateOldCurrencyRates() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (daysToKeep?: number) =>
            currencyApi.deactivateOldRates(daysToKeep),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: queryKeys.accounting.currencyRates(),
            });
        },
    });
}

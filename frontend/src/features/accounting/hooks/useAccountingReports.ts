import { useQuery, useMutation } from "@tanstack/react-query";
import { queryKeys } from "@shared/api/queryKeys";
import { useAuthUser } from "@shared/hooks/useAuthSession";
import { reportsApi } from "../api/accounting.api";

// Get accounting overview
export function useAccountingOverview(params?: {
    start_date?: string;
    end_date?: string;
    period?: "today" | "week" | "month" | "year" | "all";
}) {
    const { data: authData } = useAuthUser();
    const isAuthenticated = !!authData?.user;

    return useQuery({
        queryKey: queryKeys.accounting.overview(params),
        queryFn: () => reportsApi.getOverview(params),
        enabled: isAuthenticated,
        staleTime: 1000 * 60, // 1 minute
    });
}

// Get expenses by category
export function useExpensesByCategoryReport(params?: {
    start_date?: string;
    end_date?: string;
    category_id?: string;
}) {
    const { data: authData } = useAuthUser();
    const isAuthenticated = !!authData?.user;

    return useQuery({
        queryKey: queryKeys.accounting.expensesByCategoryReport(params),
        queryFn: () => reportsApi.getExpensesByCategory(params),
        enabled: isAuthenticated,
        staleTime: 1000 * 60, // 1 minute
    });
}

// Get expenses by period
export function useExpensesByPeriodReport(params: {
    start_date: string;
    end_date: string;
    group_by?: "day" | "week" | "month" | "year";
    category_id?: string;
}) {
    const { data: authData } = useAuthUser();
    const isAuthenticated = !!authData?.user;

    return useQuery({
        queryKey: queryKeys.accounting.expensesByPeriodReport(params),
        queryFn: () => reportsApi.getExpensesByPeriod(params),
        enabled: isAuthenticated && !!params.start_date && !!params.end_date,
        staleTime: 1000 * 60, // 1 minute
    });
}

// Get budget tracking
export function useBudgetTrackingReport(params?: {
    is_active?: boolean;
    period?: string;
}) {
    const { data: authData } = useAuthUser();
    const isAuthenticated = !!authData?.user;

    return useQuery({
        queryKey: queryKeys.accounting.budgetTrackingReport(params),
        queryFn: () => reportsApi.getBudgetTracking(params),
        enabled: isAuthenticated,
        staleTime: 1000 * 60, // 1 minute
    });
}

// Get payment methods analysis
export function usePaymentMethodsAnalysis(params?: {
    start_date?: string;
    end_date?: string;
}) {
    const { data: authData } = useAuthUser();
    const isAuthenticated = !!authData?.user;

    return useQuery({
        queryKey: queryKeys.accounting.paymentMethodsReport(params),
        queryFn: () => reportsApi.getPaymentMethodsAnalysis(params),
        enabled: isAuthenticated,
        staleTime: 1000 * 60 * 5, // 5 minutes
    });
}

// Get monthly comparison
export function useMonthlyComparison(months?: number) {
    const { data: authData } = useAuthUser();
    const isAuthenticated = !!authData?.user;

    return useQuery({
        queryKey: queryKeys.accounting.monthlyComparisonReport(months),
        queryFn: () => reportsApi.getMonthlyComparison(months),
        enabled: isAuthenticated,
        staleTime: 1000 * 60 * 5, // 5 minutes
    });
}

// Get year-to-date summary
export function useYearToDateSummary() {
    const { data: authData } = useAuthUser();
    const isAuthenticated = !!authData?.user;

    return useQuery({
        queryKey: queryKeys.accounting.yearToDateReport(),
        queryFn: () => reportsApi.getYearToDateSummary(),
        enabled: isAuthenticated,
        staleTime: 1000 * 60 * 60, // 1 hour
    });
}

// Export report
export function useExportReport() {
    return useMutation({
        mutationFn: (params: {
            report_type: string;
            format: string;
            start_date?: string;
            end_date?: string;
        }) => reportsApi.exportReport(params),
    });
}

// Poll async export status & temporary signed download URL
export function useExportStatus(exportId: string | null) {
    const { data: authData } = useAuthUser();
    const isAuthenticated = !!authData?.user;

    return useQuery({
        queryKey: queryKeys.accounting.exportStatus(exportId),
        queryFn: ({ signal }) => reportsApi.getExportStatus(exportId!, signal),
        enabled: isAuthenticated && !!exportId,
        refetchInterval: (query) => {
            const status = query.state.data?.data?.status;
            return status === "queued" ? 1500 : false;
        },
    });
}

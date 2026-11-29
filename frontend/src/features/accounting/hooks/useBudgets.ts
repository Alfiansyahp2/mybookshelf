import {
    useQuery,
    useMutation,
    useQueryClient,
    type QueryClient,
} from "@tanstack/react-query";
import { queryKeys } from "@shared/api/queryKeys";
import { useAuthUser } from "@shared/hooks/useAuthSession";
import { budgetsApi } from "../api/accounting.api";
import type {
    BudgetFormData,
    BudgetFilters,
} from "../types/accounting";

function invalidateBudgetRelatedQueries(
    queryClient: QueryClient,
    budgetId?: string,
) {
    queryClient.invalidateQueries({
        queryKey: queryKeys.accounting.budgets(),
    });
    if (budgetId) {
        queryClient.invalidateQueries({
            queryKey: queryKeys.accounting.budget(budgetId),
        });
        queryClient.invalidateQueries({
            queryKey: queryKeys.accounting.budgetProgress(budgetId),
        });
    }
    queryClient.invalidateQueries({
        queryKey: queryKeys.accounting.budgetSummary(),
    });
    queryClient.invalidateQueries({
        queryKey: queryKeys.accounting.overview(),
    });
    queryClient.invalidateQueries({
        queryKey: queryKeys.accounting.reports(),
    });
}

// Get all budgets
export function useBudgets(filters?: BudgetFilters) {
    const { data: authData } = useAuthUser();
    const isAuthenticated = !!authData?.user;

    return useQuery({
        queryKey: queryKeys.accounting.budgets(filters),
        queryFn: () => budgetsApi.getBudgets(filters),
        enabled: isAuthenticated,
        staleTime: 1000 * 60, // 1 minute
    });
}

// Get single budget
export function useBudget(id: string) {
    const { data: authData } = useAuthUser();
    const isAuthenticated = !!authData?.user;

    return useQuery({
        queryKey: queryKeys.accounting.budget(id),
        queryFn: () => budgetsApi.getBudget(id),
        enabled: isAuthenticated && !!id,
    });
}

// Create budget
export function useCreateBudget() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: BudgetFormData) => budgetsApi.createBudget(data),
        onSuccess: () => {
            invalidateBudgetRelatedQueries(queryClient);
        },
    });
}

// Update budget
export function useUpdateBudget() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
            id,
            data,
        }: {
            id: string;
            data: Partial<BudgetFormData>;
        }) => budgetsApi.updateBudget(id, data),
        onSuccess: (_, variables) => {
            invalidateBudgetRelatedQueries(queryClient, variables.id);
        },
    });
}

// Delete budget
export function useDeleteBudget() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => budgetsApi.deleteBudget(id),
        onSuccess: (_, id) => {
            invalidateBudgetRelatedQueries(queryClient, id);
        },
    });
}

// Get budget progress (metrics are already included on Budget items; kept for dedicated detail inspection)
export function useBudgetProgress(id: string) {
    const { data: authData } = useAuthUser();
    const isAuthenticated = !!authData?.user;

    return useQuery({
        queryKey: queryKeys.accounting.budgetProgress(id),
        queryFn: () => budgetsApi.getBudgetProgress(id),
        enabled: isAuthenticated && !!id,
        staleTime: 1000 * 60,
    });
}

// Get budget expenses
export function useBudgetExpenses(
    id: string,
    params?: { start_date?: string; end_date?: string; per_page?: number },
) {
    const { data: authData } = useAuthUser();
    const isAuthenticated = !!authData?.user;

    return useQuery({
        queryKey: queryKeys.accounting.budgetExpenses(id, params),
        queryFn: () => budgetsApi.getBudgetExpenses(id, params),
        enabled: isAuthenticated && !!id,
    });
}

// Reset budget period
export function useResetBudgetPeriod() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => budgetsApi.resetBudgetPeriod(id),
        onSuccess: (_, id) => {
            invalidateBudgetRelatedQueries(queryClient, id);
        },
    });
}

// Check budget alerts
export function useCheckBudgetAlerts() {
    return useMutation({
        mutationFn: () => budgetsApi.checkAlerts(),
    });
}

// Get budget summary
export function useBudgetSummary() {
    const { data: authData } = useAuthUser();
    const isAuthenticated = !!authData?.user;

    return useQuery({
        queryKey: queryKeys.accounting.budgetSummary(),
        queryFn: () => budgetsApi.getSummary(),
        enabled: isAuthenticated,
        staleTime: 1000 * 60, // 1 minute
    });
}

// Get top spending categories
export function useTopSpendingCategories(params?: {
    start_date?: string;
    end_date?: string;
    limit?: number;
}) {
    const { data: authData } = useAuthUser();
    const isAuthenticated = !!authData?.user;

    return useQuery({
        queryKey: queryKeys.accounting.topSpendingCategories(params),
        queryFn: () => budgetsApi.getTopSpendingCategories(params),
        enabled: isAuthenticated,
        staleTime: 1000 * 60, // 1 minute
    });
}

// Get performance trends
export function useBudgetPerformanceTrends(id: string) {
    const { data: authData } = useAuthUser();
    const isAuthenticated = !!authData?.user;

    return useQuery({
        queryKey: queryKeys.accounting.budgetPerformance(id),
        queryFn: () => budgetsApi.getPerformanceTrends(id),
        enabled: isAuthenticated && !!id,
    });
}

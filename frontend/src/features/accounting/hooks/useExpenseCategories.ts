import {
    useQuery,
    useMutation,
    useQueryClient,
    type QueryClient,
} from "@tanstack/react-query";
import { queryKeys } from "@shared/api/queryKeys";
import { useAuthUser } from "@shared/hooks/useAuthSession";
import { expenseCategoriesApi } from "../api/accounting.api";

function invalidateCategoryRelatedQueries(
    queryClient: QueryClient,
    categoryId?: string,
) {
    queryClient.invalidateQueries({
        queryKey: queryKeys.accounting.categories(),
    });
    if (categoryId) {
        queryClient.invalidateQueries({
            queryKey: queryKeys.accounting.category(categoryId),
        });
    }
    queryClient.invalidateQueries({
        queryKey: queryKeys.accounting.expenses(),
    });
    queryClient.invalidateQueries({
        queryKey: queryKeys.accounting.budgets(),
    });
    queryClient.invalidateQueries({
        queryKey: queryKeys.accounting.budgetSummary(),
    });
    queryClient.invalidateQueries({
        queryKey: queryKeys.accounting.topSpendingCategories(),
    });
    queryClient.invalidateQueries({
        queryKey: queryKeys.accounting.reports(),
    });
    queryClient.invalidateQueries({
        queryKey: queryKeys.accounting.overview(),
    });
    queryClient.invalidateQueries({
        queryKey: queryKeys.analytics.dashboard(),
    });
}

// Get all categories
export function useExpenseCategories() {
    const { data: authData } = useAuthUser();
    const isAuthenticated = !!authData?.user;

    return useQuery({
        queryKey: queryKeys.accounting.categories(),
        queryFn: () => expenseCategoriesApi.getCategories(),
        enabled: isAuthenticated,
        staleTime: 1000 * 60, // 1 minute
    });
}

// Get single category
export function useExpenseCategory(id: string) {
    const { data: authData } = useAuthUser();
    const isAuthenticated = !!authData?.user;

    return useQuery({
        queryKey: queryKeys.accounting.category(id),
        queryFn: () => expenseCategoriesApi.getCategory(id),
        enabled: isAuthenticated && !!id,
    });
}

// Create category
export function useCreateExpenseCategory() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: {
            name: string;
            description?: string;
            color?: string;
            icon?: string;
            monthly_budget?: number;
        }) => expenseCategoriesApi.createCategory(data),
        onSuccess: () => {
            invalidateCategoryRelatedQueries(queryClient);
        },
    });
}

// Update category
export function useUpdateExpenseCategory() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
            id,
            data,
        }: {
            id: string;
            data: Partial<{
                name: string;
                description: string;
                color: string;
                icon: string;
                monthly_budget: number;
            }>;
        }) => expenseCategoriesApi.updateCategory(id, data),
        onSuccess: (_, variables) => {
            invalidateCategoryRelatedQueries(queryClient, variables.id);
        },
    });
}

// Delete category
export function useDeleteExpenseCategory() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => expenseCategoriesApi.deleteCategory(id),
        onSuccess: (_, id) => {
            invalidateCategoryRelatedQueries(queryClient, id);
        },
    });
}

// Get default categories
export function useDefaultExpenseCategories() {
    const { data: authData } = useAuthUser();
    const isAuthenticated = !!authData?.user;

    return useQuery({
        queryKey: queryKeys.accounting.categoryDefaults(),
        queryFn: () => expenseCategoriesApi.getDefaultCategories(),
        enabled: isAuthenticated,
        staleTime: 1000 * 60 * 60, // 1 hour
    });
}

// Initialize defaults
export function useInitializeExpenseCategories() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => expenseCategoriesApi.initializeDefaults(),
        onSuccess: () => {
            invalidateCategoryRelatedQueries(queryClient);
        },
    });
}

// Get category statistics
export function useExpenseCategoryStatistics(id: string) {
    const { data: authData } = useAuthUser();
    const isAuthenticated = !!authData?.user;

    return useQuery({
        queryKey: queryKeys.accounting.categoryStatistics(id),
        queryFn: () => expenseCategoriesApi.getCategoryStatistics(id),
        enabled: isAuthenticated && !!id,
    });
}

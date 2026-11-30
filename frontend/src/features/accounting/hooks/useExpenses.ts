import {
    useQuery,
    useMutation,
    useQueryClient,
    type QueryClient,
} from "@tanstack/react-query";
import { queryKeys } from "@shared/api/queryKeys";
import { useAuthUser } from "@shared/hooks/useAuthSession";
import { expensesApi } from "../api/accounting.api";
import type {
    ExpenseFormData,
    ExpenseFilters,
} from "../types/accounting";

function invalidateExpenseRelatedQueries(
    queryClient: QueryClient,
    expenseId?: string,
) {
    queryClient.invalidateQueries({
        queryKey: queryKeys.accounting.expenses(),
    });
    if (expenseId) {
        queryClient.invalidateQueries({
            queryKey: queryKeys.accounting.expense(expenseId),
        });
    }
    queryClient.invalidateQueries({
        queryKey: queryKeys.accounting.categories(),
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
        queryKey: queryKeys.accounting.overview(),
    });
    queryClient.invalidateQueries({
        queryKey: queryKeys.accounting.reports(),
    });
    queryClient.invalidateQueries({
        queryKey: queryKeys.analytics.dashboard(),
    });
}

// Get all expenses
export function useExpenses(filters?: ExpenseFilters) {
    const { data: authData } = useAuthUser();
    const isAuthenticated = !!authData?.user;

    return useQuery({
        queryKey: queryKeys.accounting.expenses(filters),
        queryFn: () => expensesApi.getExpenses(filters),
        enabled: isAuthenticated,
        staleTime: 1000 * 60, // 1 minute
    });
}

// Get single expense
export function useExpense(id: string) {
    const { data: authData } = useAuthUser();
    const isAuthenticated = !!authData?.user;

    return useQuery({
        queryKey: queryKeys.accounting.expense(id),
        queryFn: () => expensesApi.getExpense(id),
        enabled: isAuthenticated && !!id,
    });
}

// Create expense
export function useCreateExpense() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: ExpenseFormData) => expensesApi.createExpense(data),
        onSuccess: () => {
            invalidateExpenseRelatedQueries(queryClient);
        },
    });
}

// Update expense
export function useUpdateExpense() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
            id,
            data,
        }: {
            id: string;
            data: Partial<ExpenseFormData>;
        }) => expensesApi.updateExpense(id, data),
        onSuccess: (_, variables) => {
            invalidateExpenseRelatedQueries(queryClient, variables.id);
        },
    });
}

// Delete expense
export function useDeleteExpense() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => expensesApi.deleteExpense(id),
        onSuccess: (_, id) => {
            invalidateExpenseRelatedQueries(queryClient, id);
        },
    });
}

// Upload receipt
export function useUploadReceipt() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
            id,
            receiptData,
        }: {
            id: string;
            receiptData:
                | File
                | {
                      data: string;
                      mime_type?: string;
                      filename?: string;
                  };
        }) => expensesApi.uploadReceipt(id, receiptData),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({
                queryKey: queryKeys.accounting.expenses(),
            });
            queryClient.invalidateQueries({
                queryKey: queryKeys.accounting.expense(variables.id),
            });
        },
    });
}

// Duplicate expense
export function useDuplicateExpense() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => expensesApi.duplicateExpense(id),
        onSuccess: () => {
            invalidateExpenseRelatedQueries(queryClient);
        },
    });
}

// Get expenses by category
export function useExpensesByCategory(params?: {
    start_date?: string;
    end_date?: string;
}) {
    const { data: authData } = useAuthUser();
    const isAuthenticated = !!authData?.user;

    return useQuery({
        queryKey: queryKeys.accounting.expensesByCategory(params),
        queryFn: () => expensesApi.getExpensesByCategory(params),
        enabled: isAuthenticated,
        staleTime: 1000 * 60, // 1 minute
    });
}

// Get total expenses
export function useTotalExpenses(params?: {
    start_date?: string;
    end_date?: string;
}) {
    const { data: authData } = useAuthUser();
    const isAuthenticated = !!authData?.user;

    return useQuery({
        queryKey: queryKeys.accounting.expensesTotal(params),
        queryFn: () => expensesApi.getTotalExpenses(params),
        enabled: isAuthenticated,
        staleTime: 1000 * 60, // 1 minute
    });
}

// Mark as paid
export function useMarkAsPaid() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => expensesApi.markAsPaid(id),
        onSuccess: (_, id) => {
            invalidateExpenseRelatedQueries(queryClient, id);
        },
    });
}

import { apiClient } from "@shared/api/apiClient";
import type {
    ExpenseFormData,
    BudgetFormData,
    ExpenseFilters,
    BudgetFilters,
    Budget,
    BudgetProgress,
    BudgetSummary,
    PaginatedResponse,
} from "../types/accounting";

// Expenses API
export const expensesApi = {
    // Get all expenses with filters
    getExpenses: (filters?: ExpenseFilters) =>
        apiClient.get("/v1/accounting/expenses", filters),

    // Get single expense
    getExpense: (id: string) => apiClient.get(`/v1/accounting/expenses/${id}`),

    // Create new expense
    createExpense: (data: ExpenseFormData) =>
        apiClient.post("/v1/accounting/expenses", data),

    // Update expense
    updateExpense: (id: string, data: Partial<ExpenseFormData>) =>
        apiClient.patch(`/v1/accounting/expenses/${id}`, data),

    // Delete expense
    deleteExpense: (id: string) =>
        apiClient.delete(`/v1/accounting/expenses/${id}`),

    // Upload receipt (supports File multipart upload or base64 payload)
    uploadReceipt: async (
        id: string,
        receiptInput:
            | File
            | { data: string; mime_type?: string; filename?: string },
    ) => {
        if (receiptInput instanceof File) {
            const formData = new FormData();
            formData.append("receipt", receiptInput);
            const response = await apiClient.instance.post(
                `/v1/accounting/expenses/${id}/receipt`,
                formData,
                { headers: { "Content-Type": undefined } },
            );
            return response.data;
        }
        return apiClient.post(
            `/v1/accounting/expenses/${id}/receipt`,
            receiptInput,
        );
    },

    // Get receipt
    getReceipt: (id: string) =>
        apiClient.get(`/v1/accounting/expenses/${id}/receipt`),

    // Duplicate expense
    duplicateExpense: (id: string) =>
        apiClient.post(`/v1/accounting/expenses/${id}/duplicate`),

    // Convert currency
    convertCurrency: (id: string, targetCurrency: string) =>
        apiClient.post(`/v1/accounting/expenses/${id}/convert-currency`, {
            target_currency: targetCurrency,
        }),

    // Mark as paid
    markAsPaid: (id: string) =>
        apiClient.post(`/v1/accounting/expenses/${id}/mark-paid`),

    // Send reminder
    sendReminder: (id: string) =>
        apiClient.post(`/v1/accounting/expenses/${id}/send-reminder`),

    // Get expenses by category
    getExpensesByCategory: (params?: {
        start_date?: string;
        end_date?: string;
    }) => apiClient.get("/v1/accounting/expenses/by-category", params),

    // Get total expenses
    getTotalExpenses: (params?: { start_date?: string; end_date?: string }) =>
        apiClient.get("/v1/accounting/expenses/total", params),
};

// Expense Categories API
export const expenseCategoriesApi = {
    // Get all categories
    getCategories: () => apiClient.get("/v1/accounting/categories"),

    // Get single category
    getCategory: (id: string) =>
        apiClient.get(`/v1/accounting/categories/${id}`),

    // Create new category
    createCategory: (data: {
        name: string;
        description?: string;
        color?: string;
        icon?: string;
        monthly_budget?: number;
    }) => apiClient.post("/v1/accounting/categories", data),

    // Update category
    updateCategory: (
        id: string,
        data: Partial<{
            name: string;
            description: string;
            color: string;
            icon: string;
            monthly_budget: number;
        }>,
    ) => apiClient.patch(`/v1/accounting/categories/${id}`, data),

    // Delete category
    deleteCategory: (id: string) =>
        apiClient.delete(`/v1/accounting/categories/${id}`),

    // Get default categories
    getDefaultCategories: () =>
        apiClient.get("/v1/accounting/categories/default"),

    // Initialize default categories for user
    initializeDefaults: () =>
        apiClient.post("/v1/accounting/categories/initialize-defaults"),

    // Get category statistics
    getCategoryStatistics: (id: string) =>
        apiClient.get(`/v1/accounting/categories/${id}/statistics`),
};

// Budgets API
export const budgetsApi = {
    // Get all budgets
    getBudgets: async (
        filters?: BudgetFilters,
    ): Promise<PaginatedResponse<Budget>> => {
        const sanitizedFilters = filters
            ? {
                  ...filters,
                  period:
                      filters.period === "all" ? undefined : filters.period,
              }
            : undefined;
        const response = await apiClient.get(
            "/v1/accounting/budgets",
            sanitizedFilters,
        );
        return (response?.data ?? response) as PaginatedResponse<Budget>;
    },

    // Get single budget
    getBudget: async (id: string): Promise<Budget> => {
        const response = await apiClient.get(`/v1/accounting/budgets/${id}`);
        return (response?.data ?? response) as Budget;
    },

    // Create new budget
    createBudget: async (data: BudgetFormData): Promise<Budget> => {
        const response = await apiClient.post("/v1/accounting/budgets", data);
        return (response?.data ?? response) as Budget;
    },

    // Update budget
    updateBudget: async (
        id: string,
        data: Partial<BudgetFormData>,
    ): Promise<Budget> => {
        const response = await apiClient.patch(
            `/v1/accounting/budgets/${id}`,
            data,
        );
        return (response?.data ?? response) as Budget;
    },

    // Delete budget
    deleteBudget: async (id: string): Promise<void> => {
        await apiClient.delete(`/v1/accounting/budgets/${id}`);
    },

    // Get budget progress
    getBudgetProgress: async (id: string): Promise<BudgetProgress> => {
        const response = await apiClient.get(
            `/v1/accounting/budgets/${id}/progress`,
        );
        return (response?.data ?? response) as BudgetProgress;
    },

    // Get budget expenses
    getBudgetExpenses: async (
        id: string,
        params?: { start_date?: string; end_date?: string; per_page?: number },
    ) => {
        const response = await apiClient.get(
            `/v1/accounting/budgets/${id}/expenses`,
            params,
        );
        return response?.data ?? response;
    },

    // Reset budget period
    resetBudgetPeriod: async (id: string): Promise<Budget> => {
        const response = await apiClient.post(
            `/v1/accounting/budgets/${id}/reset-period`,
        );
        return (response?.data ?? response) as Budget;
    },

    // Check budget alerts
    checkAlerts: async () => {
        const response = await apiClient.get(
            "/v1/accounting/budgets/check-alerts",
        );
        return response?.data ?? response;
    },

    // Get budget summary
    getSummary: async (): Promise<BudgetSummary> => {
        const response = await apiClient.get("/v1/accounting/budgets/summary");
        return (response?.data ?? response) as BudgetSummary;
    },

    // Get top spending categories
    getTopSpendingCategories: async (params?: {
        start_date?: string;
        end_date?: string;
        limit?: number;
    }) => {
        const response = await apiClient.get(
            "/v1/accounting/budgets/top-spending-categories",
            params,
        );
        return response?.data ?? response;
    },

    // Get performance trends
    getPerformanceTrends: async (id: string) => {
        const response = await apiClient.get(
            `/v1/accounting/budgets/${id}/performance-trends`,
        );
        return response?.data ?? response;
    },
};

// Currency API
export const currencyApi = {
    // Get all currency rates
    getRates: () => apiClient.get("/v1/accounting/currency/rates"),

    // Get specific rate
    getRate: (fromCurrency: string, toCurrency?: string) =>
        apiClient.get("/v1/accounting/currency/rates/current", {
            from_currency: fromCurrency,
            to_currency: toCurrency || "IDR",
        }),

    // Set currency rate
    setRate: (data: {
        from_currency: string;
        to_currency?: string;
        rate: number;
        effective_date?: string;
        expires_at?: string;
    }) => apiClient.post("/v1/accounting/currency/rates", data),

    // Convert amount between currencies
    convert: (amount: number, fromCurrency: string, toCurrency?: string) =>
        apiClient.post("/v1/accounting/currency/convert", {
            amount,
            from_currency: fromCurrency,
            to_currency: toCurrency || "IDR",
        }),

    // Sync live rates
    syncRates: () => apiClient.post("/v1/accounting/currency/rates/sync"),

    // Get historical rates
    getHistoricalRates: (
        fromCurrency: string,
        toCurrency?: string,
        date?: string,
    ) =>
        apiClient.get("/v1/accounting/currency/rates/historical", {
            from_currency: fromCurrency,
            to_currency: toCurrency || "IDR",
            date,
        }),

    // Bulk upsert rates
    bulkUpsertRates: (
        rates: Array<{
            from_currency: string;
            to_currency?: string;
            rate: number;
        }>,
    ) => apiClient.post("/v1/accounting/currency/rates/bulk-upsert", { rates }),

    // Get supported currencies
    getSupportedCurrencies: () =>
        apiClient.get("/v1/accounting/currency/supported"),

    // Validate currency code
    validateCurrency: (currencyCode: string) =>
        apiClient.get("/v1/accounting/currency/validate", {
            currency_code: currencyCode,
        }),

    // Get currency info
    getCurrencyInfo: (currencyCode: string) =>
        apiClient.get("/v1/accounting/currency/info", {
            currency_code: currencyCode,
        }),

    // Deactivate old rates
    deactivateOldRates: (daysToKeep?: number) =>
        apiClient.post("/v1/accounting/currency/rates/deactivate-old", {
            days_to_keep: daysToKeep || 30,
        }),
};

// Reports API
export const reportsApi = {
    // Get accounting overview
    getOverview: (params?: {
        start_date?: string;
        end_date?: string;
        period?: "today" | "week" | "month" | "year" | "all";
    }) => apiClient.get("/v1/accounting/reports/overview", params),

    // Get expenses by category
    getExpensesByCategory: (params?: {
        start_date?: string;
        end_date?: string;
        category_id?: string;
    }) => apiClient.get("/v1/accounting/reports/expenses-by-category", params),

    // Get expenses by period
    getExpensesByPeriod: (params: {
        start_date: string;
        end_date: string;
        group_by?: "day" | "week" | "month" | "year";
        category_id?: string;
    }) => apiClient.get("/v1/accounting/reports/expenses-by-period", params),

    // Get budget tracking
    getBudgetTracking: (params?: { is_active?: boolean; period?: string }) =>
        apiClient.get("/v1/accounting/reports/budget-tracking", params),

    // Get payment methods analysis
    getPaymentMethodsAnalysis: (params?: {
        start_date?: string;
        end_date?: string;
    }) => apiClient.get("/v1/accounting/reports/payment-methods", params),

    // Get monthly comparison
    getMonthlyComparison: (months?: number) =>
        apiClient.get("/v1/accounting/reports/monthly-comparison", {
            months: months || 6,
        }),

    // Get year-to-date summary
    getYearToDateSummary: () =>
        apiClient.get("/v1/accounting/reports/year-to-date"),

    // Export report (202 Accepted async queue job)
    exportReport: (params: {
        report_type: string;
        format: string;
        start_date?: string;
        end_date?: string;
    }) => apiClient.post("/v1/accounting/reports/export", params),

    // Poll async report export job status & temporary signed download URL
    getExportStatus: (exportId: string, signal?: AbortSignal) =>
        apiClient.get(
            `/v1/accounting/reports/exports/${exportId}`,
            undefined,
            signal,
        ),
};

// Combined exports
export default {
    expenses: expensesApi,
    categories: expenseCategoriesApi,
    budgets: budgetsApi,
    currency: currencyApi,
    reports: reportsApi,
};

import { apiClient } from "@shared/api/apiClient";
import {
    fetchAccountingOverview,
    type AccountingOverviewParams,
} from "@shared/hooks/useAccountingOverview";
import type { OperationQuery, SchemaOf } from "@shared/types/api";
import type {
    Expense,
    ExpenseCategory,
    ExpenseFormData,
    BudgetFormData,
    ExpenseFilters,
    BudgetFilters,
    Budget,
    BudgetProgress,
    BudgetSummary,
    CurrencyRate,
    CurrencyConversion,
    MonthlyComparison,
    YearToDateSummary,
    PaginatedResponse,
    StoreExpenseCategoryPayload,
    UpdateExpenseCategoryPayload,
    StoreBudgetPayload,
    UpdateBudgetPayload,
    UpdateExpensePayload,
    ExportReportPayload,
    SetCurrencyRatePayload,
    BulkUpsertCurrencyRatesPayload,
} from "../types/accounting";

export interface ReceiptPayload {
    temporary_url?: string;
    url?: string;
    expires_in_seconds?: number;
    data?: string;
    mime_type?: string | null;
    filename?: string | null;
}

export interface ExportJobStatusPayload {
    export_id: string;
    status: "queued" | "processing" | "completed" | "failed" | string;
    report_type?: string;
    format?: string;
    download_url?: string;
    expires_in_seconds?: number;
    error?: string;
}

function unwrapData<T>(response: unknown): T {
    if (
        response &&
        typeof response === "object" &&
        "data" in response &&
        "success" in response
    ) {
        return (response as { data: T }).data;
    }
    return response as T;
}

// Expenses API
export const expensesApi = {
    getExpenses: async (
        filters?: ExpenseFilters,
    ): Promise<PaginatedResponse<Expense>> => {
        const params: OperationQuery<"expenses.index"> | undefined = filters
            ? {
                  category_id: filters.category_id,
                  payment_method: filters.payment_method,
                  status: filters.status,
                  book_id: filters.book_id,
                  start_date: filters.start_date,
                  end_date: filters.end_date,
                  is_recurring:
                      filters.is_recurring !== undefined
                          ? String(filters.is_recurring)
                          : undefined,
                  sort_by: filters.sort_by,
                  sort_order: filters.sort_order,
                  per_page:
                      filters.per_page !== undefined
                          ? String(filters.per_page)
                          : undefined,
              }
            : undefined;
        const queryPayload = filters?.page !== undefined
            ? { ...params, page: filters.page }
            : params;
        const response = await apiClient.get(
            "/v1/accounting/expenses",
            queryPayload,
        );
        return unwrapData<PaginatedResponse<Expense>>(response);
    },

    getExpense: async (id: string): Promise<Expense> => {
        const response = await apiClient.get(`/v1/accounting/expenses/${id}`);
        return unwrapData<Expense>(response);
    },

    createExpense: async (data: ExpenseFormData): Promise<Expense> => {
        const payload: SchemaOf<"StoreExpenseRequest"> = data;
        const response = await apiClient.post(
            "/v1/accounting/expenses",
            payload,
        );
        return unwrapData<Expense>(response);
    },

    updateExpense: async (
        id: string,
        data: Partial<ExpenseFormData>,
    ): Promise<Expense> => {
        const payload: UpdateExpensePayload = data;
        const response = await apiClient.patch(
            `/v1/accounting/expenses/${id}`,
            payload,
        );
        return unwrapData<Expense>(response);
    },

    deleteExpense: async (id: string): Promise<void> => {
        await apiClient.delete(`/v1/accounting/expenses/${id}`);
    },

    uploadReceipt: async (
        id: string,
        receiptInput:
            | File
            | Pick<
                  SchemaOf<"UploadExpenseReceiptRequest">,
                  "data" | "mime_type" | "filename"
              >,
    ): Promise<Expense> => {
        if (receiptInput instanceof File) {
            const formData = new FormData();
            formData.append("receipt", receiptInput);
            const response = await apiClient.instance.post(
                `/v1/accounting/expenses/${id}/receipt`,
                formData,
                { headers: { "Content-Type": undefined } },
            );
            return unwrapData<Expense>(response.data);
        }
        const payload: SchemaOf<"UploadExpenseReceiptRequest"> = receiptInput;
        const response = await apiClient.post(
            `/v1/accounting/expenses/${id}/receipt`,
            payload,
        );
        return unwrapData<Expense>(response);
    },

    getReceipt: async (id: string): Promise<ReceiptPayload> => {
        const response = await apiClient.get(
            `/v1/accounting/expenses/${id}/receipt`,
        );
        return unwrapData<ReceiptPayload>(response);
    },

    duplicateExpense: async (id: string): Promise<Expense> => {
        const response = await apiClient.post(
            `/v1/accounting/expenses/${id}/duplicate`,
        );
        return unwrapData<Expense>(response);
    },

    convertCurrency: async (
        id: string,
        targetCurrency: string,
    ): Promise<CurrencyConversion> => {
        const payload: SchemaOf<"ConvertExpenseCurrencyRequest"> = {
            target_currency: targetCurrency,
        };
        const response = await apiClient.post(
            `/v1/accounting/expenses/${id}/convert-currency`,
            payload,
        );
        return unwrapData<CurrencyConversion>(response);
    },

    markAsPaid: async (id: string): Promise<Expense> => {
        const response = await apiClient.post(
            `/v1/accounting/expenses/${id}/mark-paid`,
        );
        return unwrapData<Expense>(response);
    },

    sendReminder: async (id: string): Promise<Expense> => {
        const response = await apiClient.post(
            `/v1/accounting/expenses/${id}/send-reminder`,
        );
        return unwrapData<Expense>(response);
    },

    getExpensesByCategory: async (
        params?: OperationQuery<"expense.getByCategory">,
    ) => {
        const response = await apiClient.get(
            "/v1/accounting/expenses/by-category",
            params,
        );
        return unwrapData<unknown>(response);
    },

    getTotalExpenses: async (
        params?: OperationQuery<"expense.getTotalExpenses">,
    ) => {
        const response = await apiClient.get(
            "/v1/accounting/expenses/total",
            params,
        );
        return unwrapData<{
            total_expenses: number;
            formatted: string;
            period: { start_date: string | null; end_date: string | null };
        }>(response);
    },
};

// Expense Categories API
export const expenseCategoriesApi = {
    getCategories: async (): Promise<ExpenseCategory[]> => {
        const response = await apiClient.get("/v1/accounting/categories");
        const unwrapped = unwrapData<ExpenseCategory[]>(response);
        return Array.isArray(unwrapped) ? unwrapped : [];
    },

    getCategory: async (id: string): Promise<ExpenseCategory> => {
        const response = await apiClient.get(`/v1/accounting/categories/${id}`);
        return unwrapData<ExpenseCategory>(response);
    },

    createCategory: async (
        data: StoreExpenseCategoryPayload,
    ): Promise<ExpenseCategory> => {
        const response = await apiClient.post("/v1/accounting/categories", data);
        return unwrapData<ExpenseCategory>(response);
    },

    updateCategory: async (
        id: string,
        data: UpdateExpenseCategoryPayload,
    ): Promise<ExpenseCategory> => {
        const response = await apiClient.patch(
            `/v1/accounting/categories/${id}`,
            data,
        );
        return unwrapData<ExpenseCategory>(response);
    },

    deleteCategory: async (id: string): Promise<void> => {
        await apiClient.delete(`/v1/accounting/categories/${id}`);
    },

    getDefaultCategories: async () => {
        const response = await apiClient.get(
            "/v1/accounting/categories/default",
        );
        return unwrapData<unknown>(response);
    },

    initializeDefaults: async (): Promise<ExpenseCategory[]> => {
        const response = await apiClient.post(
            "/v1/accounting/categories/initialize-defaults",
        );
        return unwrapData<ExpenseCategory[]>(response);
    },

    getCategoryStatistics: async (id: string) => {
        const response = await apiClient.get(
            `/v1/accounting/categories/${id}/statistics`,
        );
        return unwrapData<unknown>(response);
    },
};

// Budgets API
export const budgetsApi = {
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
        return unwrapData<PaginatedResponse<Budget>>(response);
    },

    getBudget: async (id: string): Promise<Budget> => {
        const response = await apiClient.get(`/v1/accounting/budgets/${id}`);
        return unwrapData<Budget>(response);
    },

    createBudget: async (data: BudgetFormData): Promise<Budget> => {
        const payload: StoreBudgetPayload = data;
        const response = await apiClient.post(
            "/v1/accounting/budgets",
            payload,
        );
        return unwrapData<Budget>(response);
    },

    updateBudget: async (
        id: string,
        data: Partial<BudgetFormData>,
    ): Promise<Budget> => {
        const payload: UpdateBudgetPayload = data;
        const response = await apiClient.patch(
            `/v1/accounting/budgets/${id}`,
            payload,
        );
        return unwrapData<Budget>(response);
    },

    deleteBudget: async (id: string): Promise<void> => {
        await apiClient.delete(`/v1/accounting/budgets/${id}`);
    },

    getBudgetProgress: async (id: string): Promise<BudgetProgress> => {
        const response = await apiClient.get(
            `/v1/accounting/budgets/${id}/progress`,
        );
        return unwrapData<BudgetProgress>(response);
    },

    getBudgetExpenses: async (
        id: string,
        params?: {
            start_date?: string;
            end_date?: string;
            sort_by?: string;
            sort_order?: string;
            per_page?: number | string;
        },
    ) => {
        const queryParams: OperationQuery<"budget.getExpenses"> | undefined =
            params
                ? {
                      start_date: params.start_date,
                      end_date: params.end_date,
                      sort_by: params.sort_by,
                      sort_order: params.sort_order,
                      per_page:
                          params.per_page !== undefined
                              ? String(params.per_page)
                              : undefined,
                  }
                : undefined;
        const response = await apiClient.get(
            `/v1/accounting/budgets/${id}/expenses`,
            queryParams,
        );
        return unwrapData<PaginatedResponse<Expense>>(response);
    },

    resetBudgetPeriod: async (id: string): Promise<Budget> => {
        const response = await apiClient.post(
            `/v1/accounting/budgets/${id}/reset-period`,
        );
        return unwrapData<Budget>(response);
    },

    checkAlerts: async () => {
        const response = await apiClient.get(
            "/v1/accounting/budgets/check-alerts",
        );
        return unwrapData<unknown>(response);
    },

    getSummary: async (): Promise<BudgetSummary> => {
        const response = await apiClient.get("/v1/accounting/budgets/summary");
        return unwrapData<BudgetSummary>(response);
    },

    getTopSpendingCategories: async (
        params?: OperationQuery<"budget.getTopSpendingCategories">,
    ) => {
        const response = await apiClient.get(
            "/v1/accounting/budgets/top-spending-categories",
            params,
        );
        return unwrapData<unknown>(response);
    },

    getPerformanceTrends: async (id: string) => {
        const response = await apiClient.get(
            `/v1/accounting/budgets/${id}/performance-trends`,
        );
        return unwrapData<unknown>(response);
    },
};

// Currency API
export const currencyApi = {
    getRates: async (): Promise<CurrencyRate[]> => {
        const response = await apiClient.get("/v1/accounting/currency/rates");
        return unwrapData<CurrencyRate[]>(response);
    },

    getRate: async (
        fromCurrency: string,
        toCurrency?: string,
    ): Promise<CurrencyRate> => {
        const params: OperationQuery<"currency.getRate"> = {
            from_currency: fromCurrency,
            to_currency: toCurrency || "IDR",
        };
        const response = await apiClient.get(
            "/v1/accounting/currency/rates/current",
            params,
        );
        return unwrapData<CurrencyRate>(response);
    },

    setRate: async (data: SetCurrencyRatePayload): Promise<CurrencyRate> => {
        const response = await apiClient.post(
            "/v1/accounting/currency/rates",
            data,
        );
        return unwrapData<CurrencyRate>(response);
    },

    convert: async (
        amount: number,
        fromCurrency: string,
        toCurrency?: string,
    ): Promise<CurrencyConversion> => {
        const payload: SchemaOf<"ConvertCurrencyRequest"> = {
            amount,
            from_currency: fromCurrency,
            to_currency: toCurrency || "IDR",
        };
        const response = await apiClient.post(
            "/v1/accounting/currency/convert",
            payload,
        );
        return unwrapData<CurrencyConversion>(response);
    },

    syncRates: async () => {
        const response = await apiClient.post(
            "/v1/accounting/currency/rates/sync",
        );
        return unwrapData<unknown>(response);
    },

    getHistoricalRates: async (
        fromCurrency: string,
        toCurrency?: string,
        date?: string,
    ): Promise<CurrencyRate[]> => {
        const params: OperationQuery<"currency.getHistoricalRates"> = {
            from_currency: fromCurrency,
            to_currency: toCurrency || "IDR",
            date,
        };
        const response = await apiClient.get(
            "/v1/accounting/currency/rates/historical",
            params,
        );
        return unwrapData<CurrencyRate[]>(response);
    },

    bulkUpsertRates: async (
        rates: BulkUpsertCurrencyRatesPayload["rates"],
    ) => {
        const payload: BulkUpsertCurrencyRatesPayload = { rates };
        const response = await apiClient.post(
            "/v1/accounting/currency/rates/bulk-upsert",
            payload,
        );
        return unwrapData<unknown>(response);
    },

    getSupportedCurrencies: async () => {
        const response = await apiClient.get(
            "/v1/accounting/currency/supported",
        );
        return unwrapData<unknown>(response);
    },

    validateCurrency: async (currencyCode: string) => {
        const params: OperationQuery<"currency.validateCurrency"> = {
            currency_code: currencyCode,
        };
        const response = await apiClient.get(
            "/v1/accounting/currency/validate",
            params,
        );
        return unwrapData<{ currency_code: string; is_valid: boolean }>(
            response,
        );
    },

    getCurrencyInfo: async (currencyCode: string) => {
        const params: OperationQuery<"currency.getCurrencyInfo"> = {
            currency_code: currencyCode,
        };
        const response = await apiClient.get(
            "/v1/accounting/currency/info",
            params,
        );
        return unwrapData<unknown>(response);
    },

    deactivateOldRates: async (daysToKeep?: number) => {
        const payload: SchemaOf<"DeactivateOldCurrencyRatesRequest"> = {
            days_to_keep: daysToKeep || 30,
        };
        const response = await apiClient.post(
            "/v1/accounting/currency/rates/deactivate-old",
            payload,
        );
        return unwrapData<{ deactivated_count: number }>(response);
    },
};

// Reports API
export const reportsApi = {
    getOverview: (params?: AccountingOverviewParams) =>
        fetchAccountingOverview(params),

    getExpensesByCategory: async (
        params?: OperationQuery<"accountingReport.expensesByCategory">,
    ) => {
        const response = await apiClient.get(
            "/v1/accounting/reports/expenses-by-category",
            params,
        );
        return unwrapData<unknown>(response);
    },

    getExpensesByPeriod: async (
        params: OperationQuery<"accountingReport.expensesByPeriod">,
    ) => {
        const response = await apiClient.get(
            "/v1/accounting/reports/expenses-by-period",
            params,
        );
        return unwrapData<unknown>(response);
    },

    getBudgetTracking: async (
        params?: OperationQuery<"accountingReport.budgetTracking">,
    ) => {
        const response = await apiClient.get(
            "/v1/accounting/reports/budget-tracking",
            params,
        );
        return unwrapData<unknown>(response);
    },

    getPaymentMethodsAnalysis: async (
        params?: OperationQuery<"accountingReport.paymentMethodsAnalysis">,
    ) => {
        const response = await apiClient.get(
            "/v1/accounting/reports/payment-methods",
            params,
        );
        return unwrapData<unknown>(response);
    },

    getMonthlyComparison: async (
        months?: number,
    ): Promise<MonthlyComparison[]> => {
        const params: OperationQuery<"accountingReport.monthlyComparison"> = {
            months: months || 6,
        };
        const response = await apiClient.get(
            "/v1/accounting/reports/monthly-comparison",
            params,
        );
        return unwrapData<MonthlyComparison[]>(response);
    },

    getYearToDateSummary: async (): Promise<YearToDateSummary> => {
        const response = await apiClient.get(
            "/v1/accounting/reports/year-to-date",
        );
        return unwrapData<YearToDateSummary>(response);
    },

    exportReport: async (
        params: ExportReportPayload,
    ): Promise<ExportJobStatusPayload> => {
        const response = await apiClient.post(
            "/v1/accounting/reports/export",
            params,
        );
        return unwrapData<ExportJobStatusPayload>(response);
    },

    getExportStatus: async (
        exportId: string,
        signal?: AbortSignal,
    ): Promise<ExportJobStatusPayload> => {
        const response = await apiClient.get(
            `/v1/accounting/reports/exports/${exportId}`,
            undefined,
            signal,
        );
        return unwrapData<ExportJobStatusPayload>(response);
    },
};

// Combined exports
export default {
    expenses: expensesApi,
    categories: expenseCategoriesApi,
    budgets: budgetsApi,
    currency: currencyApi,
    reports: reportsApi,
};

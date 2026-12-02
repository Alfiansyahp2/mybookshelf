import type { BookStatus } from "@shared/types";

export interface BooksFilterKey {
    status?: BookStatus;
    statuses?: BookStatus[];
    exclude_statuses?: BookStatus[];
    shelf_id?: string;
    favorite?: boolean;
    is_returned?: boolean;
    overdue?: boolean;
    borrowed_by?: string;
    has_notes?: boolean;
    genre?: string;
    year?: number;
    search?: string;
    per_page?: number;
    page?: number;
}

export const queryKeys = {
    auth: {
        all: ["auth"] as const,
        user: () => [...queryKeys.auth.all, "user"] as const,
    },
    books: {
        all: ["books"] as const,
        list: (filters?: BooksFilterKey) =>
            filters ? ([...queryKeys.books.all, filters] as const) : queryKeys.books.all,
        detail: (id: string) => [...queryKeys.books.all, id] as const,
        timeline: (id: string) => [...queryKeys.books.all, id, "timeline"] as const,
        wishlistSummary: () => [...queryKeys.books.all, "wishlist-summary"] as const,
        purchaseHistory: (months?: number) =>
            months !== undefined
                ? (["books", "purchase-history", months] as const)
                : (["books", "purchase-history"] as const),
    },
    shelves: {
        all: ["shelves"] as const,
        detail: (id: string) => [...queryKeys.shelves.all, id] as const,
        occupancy: (id: string) =>
            [...queryKeys.shelves.all, id, "occupancy"] as const,
    },
    collections: {
        all: ["collections"] as const,
        detail: (id: string) => [...queryKeys.collections.all, id] as const,
    },
    readingSessions: {
        all: ["reading-sessions"] as const,
        book: (bookId: string) =>
            [...queryKeys.readingSessions.all, "book", bookId] as const,
    },
    statistics: {
        all: ["statistics"] as const,
    },
    analytics: {
        all: ["analytics"] as const,
        dashboard: () => [...queryKeys.analytics.all, "dashboard"] as const,
    },
    achievements: {
        all: ["achievements"] as const,
    },
    accounting: {
        all: ["accounting"] as const,
        expenses: (filters?: unknown) =>
            filters !== undefined
                ? (["accounting", "expenses", filters] as const)
                : (["accounting", "expenses"] as const),
        expense: (id: string) => ["accounting", "expenses", id] as const,
        expensesByCategory: (params?: unknown) =>
            ["accounting", "expenses", "by-category", params] as const,
        expensesTotal: (params?: unknown) =>
            ["accounting", "expenses", "total", params] as const,
        categories: () => ["accounting", "categories"] as const,
        category: (id: string) => ["accounting", "categories", id] as const,
        categoryDefaults: () =>
            ["accounting", "categories", "default"] as const,
        categoryStatistics: (id: string) =>
            ["accounting", "categories", id, "statistics"] as const,
        budgets: (filters?: unknown) =>
            filters !== undefined
                ? (["accounting", "budgets", filters] as const)
                : (["accounting", "budgets"] as const),
        budget: (id: string) => ["accounting", "budgets", id] as const,
        budgetProgress: (id: string) =>
            ["accounting", "budgets", id, "progress"] as const,
        budgetExpenses: (id: string, params?: unknown) =>
            ["accounting", "budgets", id, "expenses", params] as const,
        budgetPerformance: (id: string) =>
            ["accounting", "budgets", id, "performance"] as const,
        budgetSummary: () => ["accounting", "budgets-summary"] as const,
        topSpendingCategories: (params?: unknown) =>
            ["accounting", "top-spending-categories", params] as const,
        currencyRates: () => ["accounting", "currency", "rates"] as const,
        currencyRate: (fromCurrency: string, toCurrency?: string) =>
            [
                "accounting",
                "currency",
                "rates",
                fromCurrency,
                toCurrency || "IDR",
            ] as const,
        currencyHistorical: (
            fromCurrency: string,
            toCurrency?: string,
            date?: string,
        ) =>
            [
                "accounting",
                "currency",
                "rates",
                "historical",
                fromCurrency,
                toCurrency || "IDR",
                date,
            ] as const,
        supportedCurrencies: () =>
            ["accounting", "currency", "supported"] as const,
        currencyInfo: (currencyCode: string) =>
            ["accounting", "currency", "info", currencyCode] as const,
        overview: (params?: unknown) =>
            params !== undefined
                ? (["accounting", "overview", params] as const)
                : (["accounting", "overview"] as const),
        reports: () => ["accounting", "reports"] as const,
        expensesByCategoryReport: (params?: unknown) =>
            ["accounting", "reports", "expenses-by-category", params] as const,
        expensesByPeriodReport: (params?: unknown) =>
            ["accounting", "reports", "expenses-by-period", params] as const,
        budgetTrackingReport: (params?: unknown) =>
            ["accounting", "reports", "budget-tracking", params] as const,
        paymentMethodsReport: (params?: unknown) =>
            ["accounting", "reports", "payment-methods", params] as const,
        monthlyComparisonReport: (months?: number) =>
            ["accounting", "reports", "monthly-comparison", months] as const,
        yearToDateReport: () =>
            ["accounting", "reports", "year-to-date"] as const,
        exportStatus: (exportId: string | null) =>
            ["accounting", "reports", "export-status", exportId] as const,
    },
} as const;

import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { server } from "../../../test/msw/server";
import AccountingDashboard from "./AccountingDashboard";

vi.mock("react-i18next", () => ({
    useTranslation: () => ({
        t: (_key: string, fallback?: string) => fallback || _key,
    }),
}));

vi.mock("./MonthlyExpensesChart", () => ({
    default: () => <div data-testid="monthly-expenses-chart" />,
}));

describe("AccountingDashboard overview request dedup (SEC-13)", () => {
    it("issues only one overview request when period is non-month", async () => {
        const overviewPeriods: Array<string | null> = [];

        server.use(
            http.get("http://localhost:8000/api/v1/auth/me", () =>
                HttpResponse.json({
                    success: true,
                    data: {
                        user: {
                            id: "u1",
                            name: "Reader",
                            email: "reader@example.com",
                        },
                    },
                }),
            ),
            http.get(
                "http://localhost:8000/api/v1/accounting/reports/overview",
                ({ request }) => {
                    const url = new URL(request.url);
                    overviewPeriods.push(url.searchParams.get("period"));
                    return HttpResponse.json({
                        success: true,
                        data: {
                            period: {
                                start_date: "2026-01-01",
                                end_date: "2026-12-31",
                                period_type: url.searchParams.get("period") || "year",
                            },
                            summary: {
                                total_expenses: 250000,
                                formatted_total: "Rp 250.000,00",
                                pending_expenses: 0,
                                this_month_expenses: 250000,
                                last_month_expenses: 0,
                                month_over_month_change: 0,
                            },
                            budget: {
                                total_budget: 1000000,
                                total_spent: 250000,
                                remaining: 750000,
                                active_budgets_count: 1,
                                exceeded_count: 0,
                                warning_count: 0,
                            },
                            expenses_by_category: [],
                            top_spending_categories: [],
                            recent_expenses: [],
                        },
                    });
                },
            ),
        );

        const queryClient = new QueryClient({
            defaultOptions: {
                queries: { retry: false },
            },
        });

        render(
            <QueryClientProvider client={queryClient}>
                <AccountingDashboard period="year" />
            </QueryClientProvider>,
        );

        await screen.findByText("Accounting Overview");
        expect(overviewPeriods).toEqual(["year"]);
    });
});

import { describe, expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "../../../test/msw/server";
import { renderWithProviders } from "../../../test/testUtils";
import BudgetTracker from "./BudgetTracker";

describe("BudgetTracker", () => {
    it("renders computed budget progress, statuses, and alerts without N+1 progress requests", async () => {
        let progressCalls = 0;

        server.use(
            http.get("http://localhost:8000/api/v1/accounting/budgets", () =>
                HttpResponse.json({
                    success: true,
                    message: "Budgets retrieved successfully",
                    data: {
                        data: [
                            {
                                id: "b-healthy",
                                user_id: "u1",
                                name: "Fiction Monthly",
                                amount: 200000,
                                currency: "IDR",
                                amount_base_currency: 200000,
                                period: "monthly",
                                start_date: "2026-11-01T00:00:00+00:00",
                                alert_threshold: 80,
                                is_active: true,
                                total_spent: 50000,
                                remaining_amount: 150000,
                                usage_percentage: 25,
                                status: "healthy",
                                category: {
                                    id: "c1",
                                    user_id: "u1",
                                    name: "Book Purchases",
                                    color: "#3B82F6",
                                    icon: "📚",
                                    is_default: true,
                                    budget_currency: "IDR",
                                    created_at: "2026-11-01T00:00:00+00:00",
                                    updated_at: "2026-11-01T00:00:00+00:00",
                                },
                                created_at: "2026-11-01T00:00:00+00:00",
                                updated_at: "2026-11-01T00:00:00+00:00",
                            },
                            {
                                id: "b-warning",
                                user_id: "u1",
                                name: "Tech Books",
                                amount: 100000,
                                currency: "IDR",
                                amount_base_currency: 100000,
                                period: "monthly",
                                start_date: "2026-11-01T00:00:00+00:00",
                                alert_threshold: 80,
                                is_active: true,
                                total_spent: 85000,
                                remaining_amount: 15000,
                                usage_percentage: 85,
                                status: "warning",
                                created_at: "2026-11-01T00:00:00+00:00",
                                updated_at: "2026-11-01T00:00:00+00:00",
                            },
                            {
                                id: "b-exceeded",
                                user_id: "u1",
                                name: "Hardcover Collectors",
                                amount: 100000,
                                currency: "IDR",
                                amount_base_currency: 100000,
                                period: "monthly",
                                start_date: "2026-11-01T00:00:00+00:00",
                                alert_threshold: 80,
                                is_active: true,
                                total_spent: 120000,
                                remaining_amount: 0,
                                usage_percentage: 120,
                                status: "exceeded",
                                created_at: "2026-11-01T00:00:00+00:00",
                                updated_at: "2026-11-01T00:00:00+00:00",
                            },
                        ],
                        current_page: 1,
                        last_page: 1,
                        per_page: 15,
                        total: 3,
                    },
                }),
            ),
            http.get(
                "http://localhost:8000/api/v1/accounting/budgets/summary",
                () =>
                    HttpResponse.json({
                        success: true,
                        message: "Budget summary retrieved successfully",
                        data: {
                            total_budget: 400000,
                            total_spent: 255000,
                            total_remaining: 165000,
                            overall_usage_percentage: 63.8,
                            active_budgets_count: 3,
                            exceeded_count: 1,
                            warning_count: 1,
                            healthy_count: 1,
                        },
                    }),
            ),
            http.get(
                "http://localhost:8000/api/v1/accounting/budgets/:id/progress",
                () => {
                    progressCalls += 1;
                    return HttpResponse.json({ success: true, data: {} });
                },
            ),
        );

        renderWithProviders(<BudgetTracker />);

        await waitFor(() =>
            expect(screen.getByText("Fiction Monthly")).toBeInTheDocument(),
        );

        expect(screen.getByText("Tech Books")).toBeInTheDocument();
        expect(screen.getByText("Hardcover Collectors")).toBeInTheDocument();
        expect(screen.getByText("25.0%")).toBeInTheDocument();
        expect(screen.getByText("85.0%")).toBeInTheDocument();
        expect(screen.getByText("120.0%")).toBeInTheDocument();
        expect(screen.getByText("63.8%")).toBeInTheDocument();
        expect(screen.getByText("1 Budget(s) Exceeded")).toBeInTheDocument();
        expect(
            screen.getByText("1 Budget(s) at Warning Level"),
        ).toBeInTheDocument();

        // No dead placeholder actions with empty handlers should be rendered
        expect(screen.queryByText("Add Budget")).not.toBeInTheDocument();
        expect(progressCalls).toBe(0);
    });
});

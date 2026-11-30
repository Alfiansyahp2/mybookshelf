import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "../../../test/msw/server";
import { useBudgets } from "./useBudgets";
import { useExpenses } from "./useExpenses";

describe("accounting hooks auth session gating", () => {
    it("suppresses accounting queries and avoids refetch loops when /v1/auth/me returns 401", async () => {
        let authMeCalls = 0;
        let expensesCalls = 0;
        let budgetsCalls = 0;

        window.history.pushState({}, "", "/login");

        server.use(
            http.get("http://localhost:8000/api/v1/auth/me", () => {
                authMeCalls += 1;
                return HttpResponse.json(
                    { message: "Unauthenticated." },
                    { status: 401 },
                );
            }),
            http.get("http://localhost:8000/api/v1/accounting/expenses", () => {
                expensesCalls += 1;
                return HttpResponse.json({ success: true, data: [] });
            }),
            http.get("http://localhost:8000/api/v1/accounting/budgets", () => {
                budgetsCalls += 1;
                return HttpResponse.json({ success: true, data: [] });
            }),
        );

        const isolatedClient = new QueryClient({
            defaultOptions: { queries: { retry: false } },
        });
        const wrapper = ({ children }: { children: ReactNode }) => (
            <QueryClientProvider client={isolatedClient}>
                {children}
            </QueryClientProvider>
        );

        const { result } = renderHook(
            () => ({
                expenses: useExpenses(),
                budgets: useBudgets(),
            }),
            { wrapper },
        );

        await waitFor(() => expect(authMeCalls).toBe(1));
        await new Promise((resolve) => setTimeout(resolve, 40));

        expect(authMeCalls).toBe(1);
        expect(expensesCalls).toBe(0);
        expect(budgetsCalls).toBe(0);
        expect(result.current.expenses.fetchStatus).toBe("idle");
        expect(result.current.budgets.fetchStatus).toBe("idle");
    });
});

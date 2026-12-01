import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { queryClient as appQueryClient } from "@shared/api/reactQuery";
import { queryKeys } from "@shared/api/queryKeys";
import { server } from "../../../test/msw/server";
import { useCreateExpense } from "./useExpenses";

describe("useExpenses & non-idempotent mutation safety", () => {
    it("fails immediately without retrying when a POST mutation receives 503", async () => {
        let postCalls = 0;

        server.use(
            http.post("http://localhost:8000/api/v1/accounting/expenses", () => {
                postCalls += 1;
                return HttpResponse.json(
                    { success: false, message: "Service Unavailable" },
                    { status: 503 },
                );
            }),
        );

        const client = new QueryClient({
            defaultOptions: appQueryClient.getDefaultOptions(),
        });
        const wrapper = ({ children }: { children: ReactNode }) => (
            <QueryClientProvider client={client}>
                {children}
            </QueryClientProvider>
        );

        const { result } = renderHook(() => useCreateExpense(), { wrapper });

        await expect(
            result.current.mutateAsync({
                title: "Designing Data-Intensive Applications",
                amount: 450000,
                currency: "IDR",
                payment_method: "cash",
            }),
        ).rejects.toThrow();

        await waitFor(() => expect(result.current.isError).toBe(true));
        expect(postCalls).toBe(1);
    });

    it("invalidates budgets, categories, and analytics.dashboard caches after creating an expense", async () => {
        server.use(
            http.post(
                "http://localhost:8000/api/v1/accounting/expenses",
                async ({ request }) => {
                    const body = (await request.json()) as Record<
                        string,
                        unknown
                    >;
                    return HttpResponse.json(
                        {
                            success: true,
                            data: { id: "exp-101", ...body },
                        },
                        { status: 201 },
                    );
                },
            ),
        );

        const client = new QueryClient({
            defaultOptions: appQueryClient.getDefaultOptions(),
        });
        client.setQueryData(queryKeys.accounting.budgets(), { data: [] });
        client.setQueryData(queryKeys.accounting.categories(), []);
        client.setQueryData(queryKeys.analytics.dashboard(), { overview: {} });

        const invalidateSpy = vi.spyOn(client, "invalidateQueries");
        const wrapper = ({ children }: { children: ReactNode }) => (
            <QueryClientProvider client={client}>
                {children}
            </QueryClientProvider>
        );

        const { result } = renderHook(() => useCreateExpense(), { wrapper });

        await result.current.mutateAsync({
            title: "Clean Code",
            amount: 250000,
            currency: "IDR",
            payment_method: "transfer",
        });

        expect(invalidateSpy).toHaveBeenCalledWith({
            queryKey: queryKeys.accounting.budgets(),
        });
        expect(invalidateSpy).toHaveBeenCalledWith({
            queryKey: queryKeys.accounting.categories(),
        });
        expect(invalidateSpy).toHaveBeenCalledWith({
            queryKey: queryKeys.analytics.dashboard(),
        });
    });
});

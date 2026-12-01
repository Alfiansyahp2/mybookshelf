import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { server } from "../../test/msw/server";
import {
    apiClient,
    isPublicRoute,
    setOnUnauthorizedHandler,
} from "./apiClient";
import { queryClient } from "./reactQuery";

describe("apiClient security & session hygiene", () => {
    afterEach(() => {
        setOnUnauthorizedHandler(null);
        queryClient.clear();
        window.history.pushState({}, "", "/");
        vi.restoreAllMocks();
    });

    it("configures a bounded 20s timeout and identifies public vs protected routes", () => {
        expect(apiClient.instance.defaults.timeout).toBe(20_000);

        expect(isPublicRoute("/")).toBe(true);
        expect(isPublicRoute("/landing")).toBe(true);
        expect(isPublicRoute("/landing/book/abc")).toBe(true);
        expect(isPublicRoute("/book/abc")).toBe(true);
        expect(isPublicRoute("/login")).toBe(true);
        expect(isPublicRoute("/register")).toBe(true);

        expect(isPublicRoute("/dashboard")).toBe(false);
        expect(isPublicRoute("/accounting")).toBe(false);
        expect(isPublicRoute("/library")).toBe(false);
    });

    it("clears cached user & queryClient and invokes unauthorized handler on protected route 401", async () => {
        localStorage.setItem("user", JSON.stringify({ id: "u1", name: "Reader" }));
        queryClient.setQueryData(["accounting", "expenses"], [{ id: "e1" }]);
        const clearSpy = vi.spyOn(queryClient, "clear");
        const onUnauthorized = vi.fn();

        window.history.pushState({}, "", "/accounting");
        setOnUnauthorizedHandler(onUnauthorized);

        server.use(
            http.get("http://localhost:8000/api/v1/accounting/expenses", () =>
                HttpResponse.json({ message: "Unauthenticated." }, { status: 401 }),
            ),
        );

        await expect(apiClient.get("/v1/accounting/expenses")).rejects.toThrow();

        expect(localStorage.getItem("user")).toBeNull();
        expect(clearSpy).toHaveBeenCalledTimes(1);
        expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
        expect(onUnauthorized).toHaveBeenCalledTimes(1);
    });

    it("clears cache on 401 without triggering redirect handler on public routes", async () => {
        localStorage.setItem("user", JSON.stringify({ id: "u1" }));
        const clearSpy = vi.spyOn(queryClient, "clear");
        const onUnauthorized = vi.fn();

        window.history.pushState({}, "", "/login");
        setOnUnauthorizedHandler(onUnauthorized);

        server.use(
            http.get("http://localhost:8000/api/v1/auth/me", () =>
                HttpResponse.json({ message: "Unauthenticated." }, { status: 401 }),
            ),
        );

        await expect(apiClient.get("/v1/auth/me")).rejects.toThrow();

        expect(localStorage.getItem("user")).toBeNull();
        expect(clearSpy).toHaveBeenCalledTimes(1);
        expect(onUnauthorized).not.toHaveBeenCalled();
    });
});

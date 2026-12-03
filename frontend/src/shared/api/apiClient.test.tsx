import axios from "axios";
import { delay, http, HttpResponse } from "msw";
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
        expect(isPublicRoute("/forgot-password")).toBe(true);
        expect(isPublicRoute("/reset-password")).toBe(true);
        expect(isPublicRoute("/verify-email")).toBe(true);
        expect(isPublicRoute("/email/verify/u1/hash1")).toBe(true);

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

    it("fetches Sanctum CSRF cookie from origin root and uploads FormData without forcing application/json", async () => {
        let csrfHit = false;
        let receivedContentType: string | null = null;

        server.use(
            http.get("http://localhost:8000/sanctum/csrf-cookie", () => {
                csrfHit = true;
                return HttpResponse.json({}, { status: 204 });
            }),
            http.post(
                "http://localhost:8000/api/v1/books/b1/cover",
                ({ request }) => {
                    receivedContentType = request.headers.get("content-type");
                    return HttpResponse.json({
                        success: true,
                        data: { cover_image: "/storage/covers/b1.jpg" },
                    });
                },
            ),
        );

        await apiClient.getCsrfCookie();
        expect(csrfHit).toBe(true);

        const formData = new FormData();
        formData.append(
            "cover",
            new File(["img"], "cover.png", { type: "image/png" }),
        );
        const res = await apiClient.post("/v1/books/b1/cover", formData);
        expect(res?.data?.cover_image).toBe("/storage/covers/b1.jpg");
        expect(receivedContentType).toContain("multipart/form-data");
    });

    it("fails measurably when a request exceeds the configured timeout", async () => {
        const originalTimeout = apiClient.instance.defaults.timeout;
        const originalAdapter = apiClient.instance.defaults.adapter;
        apiClient.instance.defaults.timeout = 40;
        apiClient.instance.defaults.adapter = "fetch";

        server.use(
            http.get("http://localhost:8000/api/v1/books", async () => {
                await delay(250);
                return HttpResponse.json({ success: true, data: [] });
            }),
        );

        try {
            let caught: unknown;
            try {
                await apiClient.get("/v1/books");
            } catch (error) {
                caught = error;
            }

            expect(axios.isAxiosError(caught)).toBe(true);
            if (axios.isAxiosError(caught)) {
                expect(["ETIMEDOUT", "ECONNABORTED"]).toContain(caught.code);
                expect(caught.message.toLowerCase()).toContain("timeout");
            }
        } finally {
            apiClient.instance.defaults.timeout = originalTimeout;
            apiClient.instance.defaults.adapter = originalAdapter;
        }
    });
});

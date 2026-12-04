import axios, { AxiosError } from "axios";
import { queryClient } from "@shared/api/reactQuery";
import { clearStoredAuthUser } from "@shared/lib/authStorage";
import { reportClientError, setLastRequestId } from "@shared/lib/telemetry";

// API base URL - in production this should come from environment variables
const API_BASE_URL =
    import.meta.env.VITE_API_URL || "http://localhost:8000/api";
const LARAVEL_ORIGIN_URL = API_BASE_URL.replace(/\/api\/?$/, "");

const REQUEST_TIMEOUT_MS = 20_000;

const PUBLIC_EXACT_ROUTES = new Set([
    "/",
    "/landing",
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
    "/verify-email",
]);
const PUBLIC_PREFIX_ROUTES = [
    "/landing/book/",
    "/book/",
    "/email/verify/",
];

export function isPublicRoute(pathname: string): boolean {
    if (PUBLIC_EXACT_ROUTES.has(pathname)) {
        return true;
    }

    return PUBLIC_PREFIX_ROUTES.some((prefix) => pathname.startsWith(prefix));
}

type UnauthorizedHandler = () => void;
let onUnauthorizedHandler: UnauthorizedHandler | null = null;

export function setOnUnauthorizedHandler(
    handler: UnauthorizedHandler | null,
): void {
    onUnauthorizedHandler = handler;
}

// Helper function to get CSRF token from cookies
function getCsrfToken(): string | undefined {
    const match = document.cookie.match(/XSRF-TOKEN=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : undefined;
}

class ApiClient {
    private client;

    constructor() {
        this.client = axios.create({
            baseURL: API_BASE_URL,
            timeout: REQUEST_TIMEOUT_MS,
            headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
            },
            withCredentials: true, // Required for Sanctum SPA authentication
        });

        // Request interceptor - add CSRF token for mutating requests and let browser set FormData boundary
        this.client.interceptors.request.use(
            (config) => {
                if (
                    typeof FormData !== "undefined" &&
                    config.data instanceof FormData &&
                    config.headers
                ) {
                    delete config.headers["Content-Type"];
                }

                if (
                    ["post", "put", "patch", "delete"].includes(
                        config.method?.toLowerCase() || "",
                    )
                ) {
                    const csrfToken = getCsrfToken();
                    if (csrfToken) {
                        config.headers["X-XSRF-TOKEN"] = csrfToken;
                    }
                }
                return config;
            },
            (error) => Promise.reject(error),
        );

        // Response interceptor - track request ID, report 5xx, clear stale user profile on 401
        this.client.interceptors.response.use(
            (response) => {
                const requestId = response.headers?.["x-request-id"];
                if (typeof requestId === "string") {
                    setLastRequestId(requestId);
                }
                return response;
            },
            (error: AxiosError) => {
                const requestId = error.response?.headers?.["x-request-id"];
                if (typeof requestId === "string") {
                    setLastRequestId(requestId);
                }
                const status = error.response?.status;
                if (status === 401) {
                    clearStoredAuthUser();
                    queryClient.clear();
                    if (
                        typeof window !== "undefined" &&
                        !isPublicRoute(window.location.pathname)
                    ) {
                        onUnauthorizedHandler?.();
                    }
                }
                if (status !== undefined && status >= 500) {
                    reportClientError(error, {
                        status,
                        url: error.config?.url,
                        method: error.config?.method,
                    });
                }
                return Promise.reject(error);
            },
        );
    }

    async getCsrfCookie(): Promise<void> {
        await this.client.get("/sanctum/csrf-cookie", {
            baseURL: LARAVEL_ORIGIN_URL,
        });
    }

    async get(url: string, params?: Record<string, unknown>, signal?: AbortSignal) {
        const response = await this.client.get(url, { params, signal });
        return response.data;
    }

    async post(url: string, data?: unknown, signal?: AbortSignal) {
        const response = await this.client.post(url, data, { signal });
        return response.data;
    }

    async patch(url: string, data?: unknown, signal?: AbortSignal) {
        const response = await this.client.patch(url, data, { signal });
        return response.data;
    }

    async put(url: string, data?: unknown, signal?: AbortSignal) {
        const response = await this.client.put(url, data, { signal });
        return response.data;
    }

    async delete(url: string, signal?: AbortSignal) {
        const response = await this.client.delete(url, { signal });
        return response.data;
    }

    get instance() {
        return this.client;
    }
}

export const apiClient = new ApiClient();
export default apiClient.instance;

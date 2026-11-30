import axios from "axios";
import { apiClient } from "@shared/api/apiClient";
import { authSessionApi } from "@shared/hooks/useAuthSession";
import type { AuthUser, SchemaOf } from "@shared/types/api";

// Get the base API URL without the /api prefix
const API_BASE_URL =
    import.meta.env.VITE_API_URL || "http://localhost:8000/api";
const LARAVEL_BASE_URL = API_BASE_URL.replace("/api", "");

export type User = AuthUser;
export type LoginCredentials = SchemaOf<"LoginRequest">;
export type RegisterCredentials = SchemaOf<"RegisterRequest">;

export interface AuthResponse {
    user: User;
}

export const authApi = {
    /**
     * Get CSRF cookie for Sanctum SPA authentication.
     */
    async getCsrfCookie(): Promise<void> {
        await axios.get(`${LARAVEL_BASE_URL}/sanctum/csrf-cookie`, {
            withCredentials: true,
            headers: {
                Accept: "application/json",
            },
        });
    },

    /**
     * Login user (SPA session-based).
     */
    async login(credentials: LoginCredentials): Promise<AuthResponse> {
        await this.getCsrfCookie();
        const response = await apiClient.post("/v1/auth/login", credentials);
        return response.data || response;
    },

    /**
     * Register new user (SPA session-based).
     */
    async register(credentials: RegisterCredentials): Promise<AuthResponse> {
        await this.getCsrfCookie();
        const response = await apiClient.post("/v1/auth/register", credentials);
        return response.data || response;
    },

    me: authSessionApi.me,
    logout: authSessionApi.logout,
    updateProfile: authSessionApi.updateProfile,
    updatePassword: authSessionApi.updatePassword,
};

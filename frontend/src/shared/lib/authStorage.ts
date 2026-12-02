import type { AuthUser } from "@shared/types/api";

export const AUTH_USER_STORAGE_KEY = "user";

/**
 * Read the cached authenticated user snapshot from localStorage.
 */
export function getStoredAuthUser(): AuthUser | null {
    if (typeof window === "undefined") return null;

    const raw = localStorage.getItem(AUTH_USER_STORAGE_KEY);
    if (!raw) return null;

    try {
        return JSON.parse(raw) as AuthUser;
    } catch {
        localStorage.removeItem(AUTH_USER_STORAGE_KEY);
        return null;
    }
}

/**
 * Persist the authenticated user profile snapshot to localStorage.
 */
export function setStoredAuthUser(user: AuthUser): void {
    if (typeof window === "undefined") return;
    localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(user));
}

/**
 * Clear cached authenticated user state from localStorage.
 */
export function clearStoredAuthUser(): void {
    if (typeof window === "undefined") return;
    localStorage.removeItem(AUTH_USER_STORAGE_KEY);
}

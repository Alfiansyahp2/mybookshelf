import type { AuthUser } from "@shared/types/api";

export const AUTH_USER_STORAGE_KEY = "user";

export const APP_STORAGE_KEYS = [
    AUTH_USER_STORAGE_KEY,
    "theme",
    "app_palette",
    "app_light_palette",
    "app_dark_palette",
    "mybookshelf_lighting",
    "mybookshelf_notifications",
    "clock_format",
    "clock_timezone",
] as const;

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

/**
 * Remove only application-owned keys from localStorage without wiping unrelated domain data.
 */
export function clearAppStorage(): void {
    if (typeof window === "undefined") return;
    for (const key of APP_STORAGE_KEYS) {
        localStorage.removeItem(key);
    }
}

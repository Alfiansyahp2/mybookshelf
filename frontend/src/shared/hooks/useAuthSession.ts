import {
    useMutation,
    useQuery,
    useQueryClient,
    type QueryClient,
} from "@tanstack/react-query";
import { apiClient } from "@shared/api/apiClient";
import { queryKeys } from "@shared/api/queryKeys";
import {
    clearStoredAuthUser,
    setStoredAuthUser,
} from "@shared/lib/authStorage";
import type { AuthUser, SchemaOf } from "@shared/types/api";

export interface AuthSessionResponse {
    user: AuthUser;
}

export type UpdateProfilePayload = SchemaOf<"UpdateProfileRequest">;
export type UpdatePasswordPayload = SchemaOf<"UpdatePasswordRequest">;

/**
 * Sync localStorage user snapshot and React Query auth cache after auth mutations.
 */
export function syncAuthSessionUser(
    queryClient: QueryClient,
    data: AuthSessionResponse | undefined,
): void {
    if (data?.user) {
        setStoredAuthUser(data.user);
        queryClient.setQueryData(queryKeys.auth.user(), data);
    }
    queryClient.invalidateQueries({ queryKey: queryKeys.auth.all });
}

export const authSessionApi = {
    async me(): Promise<AuthSessionResponse> {
        const response = await apiClient.get("/v1/auth/me");
        return (response.data?.data ||
            response.data ||
            response) as AuthSessionResponse;
    },

    async logout(): Promise<void> {
        await apiClient.post("/v1/auth/logout");
    },

    async updateProfile(
        data: UpdateProfilePayload,
    ): Promise<AuthSessionResponse> {
        const response = await apiClient.put("/v1/user/profile", data);
        return (response.data?.data ||
            response.data ||
            response) as AuthSessionResponse;
    },

    async updatePassword(data: UpdatePasswordPayload): Promise<void> {
        await apiClient.put("/v1/user/password", data);
    },

    async resendVerification(): Promise<{ sent?: boolean; verified?: boolean }> {
        const response = await apiClient.post(
            "/v1/auth/email/verification-notification",
        );
        return (response.data?.data || response.data || response) as {
            sent?: boolean;
            verified?: boolean;
        };
    },

    async verifyEmail(
        id: string,
        hash: string,
        queryString = "",
    ): Promise<{ verified: boolean; user?: AuthUser }> {
        const suffix = queryString.startsWith("?")
            ? queryString
            : queryString
              ? `?${queryString}`
              : "";
        const response = await apiClient.get(
            `/v1/auth/email/verify/${id}/${hash}${suffix}`,
        );
        return (response.data?.data || response.data || response) as {
            verified: boolean;
            user?: AuthUser;
        };
    },
};

/**
 * Shared Sanctum session query used across feature hooks to gate authenticated requests
 * without introducing cross-feature imports between feature slices.
 */
export function useAuthUser() {
    return useQuery<AuthSessionResponse>({
        queryKey: queryKeys.auth.user(),
        queryFn: async () => {
            const data = await authSessionApi.me();
            if (data?.user) {
                setStoredAuthUser(data.user);
            }
            return data;
        },
        retry: false,
        staleTime: 5 * 60 * 1000,
    });
}

/**
 * Shared logout mutation so shell chrome, auth, and settings do not cross-import.
 */
export function useLogout() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => authSessionApi.logout(),
        onSuccess: () => {
            clearStoredAuthUser();
            queryClient.clear();
        },
    });
}

/**
 * Shared profile update mutation usable by settings without importing features/auth.
 */
export function useUpdateProfile() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: UpdateProfilePayload) =>
            authSessionApi.updateProfile(data),
        onSuccess: (data) => {
            syncAuthSessionUser(queryClient, data);
        },
    });
}

/**
 * Shared password update mutation usable by settings without importing features/auth.
 */
export function useUpdatePassword() {
    return useMutation({
        mutationFn: (data: UpdatePasswordPayload) =>
            authSessionApi.updatePassword(data),
    });
}

/**
 * Shared mutation to resend the authenticated user's verification email.
 */
export function useResendVerification() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => authSessionApi.resendVerification(),
        onSuccess: (data) => {
            if (data?.verified) {
                queryClient.invalidateQueries({ queryKey: queryKeys.auth.all });
            }
        },
    });
}

/**
 * Shared mutation to confirm a signed verification link via GET /v1/auth/email/verify/{id}/{hash}.
 */
export function useVerifyEmail() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
            id,
            hash,
            queryString,
        }: {
            id: string;
            hash: string;
            queryString?: string;
        }) => authSessionApi.verifyEmail(id, hash, queryString),
        onSuccess: (data) => {
            if (data?.user) {
                syncAuthSessionUser(queryClient, { user: data.user });
            } else {
                queryClient.invalidateQueries({ queryKey: queryKeys.auth.all });
            }
        },
    });
}

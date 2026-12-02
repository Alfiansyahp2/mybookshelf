import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
    syncAuthSessionUser,
    useAuthUser,
    useLogout,
    useUpdateProfile,
    useUpdatePassword,
} from "@shared/hooks/useAuthSession";
import {
    authApi,
    type LoginCredentials,
    type RegisterCredentials,
} from "../api/auth.api";

export { useAuthUser, useLogout, useUpdateProfile, useUpdatePassword };

/**
 * Hook to login user.
 */
export function useLogin() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (credentials: LoginCredentials) =>
            authApi.login(credentials),
        onSuccess: (data) => {
            syncAuthSessionUser(queryClient, data);
        },
    });
}

/**
 * Hook to register new user.
 */
export function useRegister() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (credentials: RegisterCredentials) =>
            authApi.register(credentials),
        onSuccess: (data) => {
            syncAuthSessionUser(queryClient, data);
        },
    });
}

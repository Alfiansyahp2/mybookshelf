import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@shared/api/queryKeys";
import {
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
            if (data?.user) {
                localStorage.setItem("user", JSON.stringify(data.user));
                queryClient.setQueryData(queryKeys.auth.user(), data);
            }
            queryClient.invalidateQueries({ queryKey: queryKeys.auth.all });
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
            if (data?.user) {
                localStorage.setItem("user", JSON.stringify(data.user));
                queryClient.setQueryData(queryKeys.auth.user(), data);
            }
            queryClient.invalidateQueries({ queryKey: queryKeys.auth.all });
        },
    });
}

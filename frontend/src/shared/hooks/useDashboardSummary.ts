import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@shared/api/apiClient";
import { queryKeys } from "@shared/api/queryKeys";
import type {
    DashboardSummary,
    DashboardSummaryApiResponse,
} from "@shared/types/dashboard";
import { useAuthUser } from "./useAuthSession";

export function useDashboardSummary() {
    const { data: authData } = useAuthUser();
    const isAuthenticated = !!authData?.user;

    return useQuery({
        queryKey: queryKeys.analytics.dashboard(),
        queryFn: async ({ signal }): Promise<DashboardSummary> => {
            const response: DashboardSummaryApiResponse = await apiClient.get(
                "/v1/analytics/dashboard",
                undefined,
                signal,
            );
            return response.data;
        },
        enabled: isAuthenticated,
        staleTime: 60_000,
    });
}

import { apiClient } from "@shared/api/apiClient";
import type {
    DashboardSummary,
    DashboardSummaryApiResponse,
} from "@shared/types/dashboard";

export type {
    DashboardOverviewSummary,
    YearlyStatSummary,
    DashboardSummary,
    DashboardSummaryApiResponse,
} from "@shared/types/dashboard";

export const analyticsApi = {
    async getDashboardSummary(signal?: AbortSignal): Promise<DashboardSummary> {
        const response: DashboardSummaryApiResponse = await apiClient.get(
            "/v1/analytics/dashboard",
            undefined,
            signal,
        );
        return response.data;
    },
};

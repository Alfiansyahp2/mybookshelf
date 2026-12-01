import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@shared/api/apiClient";
import { queryKeys } from "@shared/api/queryKeys";
import type { AccountingOverview } from "@shared/types/accounting";
import type { OperationQuery } from "@shared/types/api";
import { useAuthUser } from "./useAuthSession";

export type AccountingOverviewParams =
    OperationQuery<"accountingReport.overview">;

export async function fetchAccountingOverview(
    params?: AccountingOverviewParams,
): Promise<AccountingOverview> {
    const response = await apiClient.get(
        "/v1/accounting/reports/overview",
        params,
    );
    return (response?.data ?? response) as AccountingOverview;
}

/**
 * Shared accounting overview read-model query so analytics & dashboard widgets
 * can consume summary metrics without cross-feature imports to features/accounting.
 */
export function useAccountingOverview(params?: AccountingOverviewParams) {
    const { data: authData } = useAuthUser();
    const isAuthenticated = !!authData?.user;

    return useQuery({
        queryKey: queryKeys.accounting.overview(params),
        queryFn: () => fetchAccountingOverview(params),
        enabled: isAuthenticated,
        staleTime: 1000 * 60, // 1 minute
    });
}

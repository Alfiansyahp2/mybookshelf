<?php

namespace App\Http\Controllers\Api\V1\Accounting;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Accounting\AccountingOverviewRequest;
use App\Http\Requests\Api\V1\Accounting\BudgetTrackingRequest;
use App\Http\Requests\Api\V1\Accounting\DateRangeRequest;
use App\Http\Requests\Api\V1\Accounting\ExpensesByPeriodRequest;
use App\Http\Requests\Api\V1\Accounting\ExportReportRequest;
use App\Http\Requests\Api\V1\Accounting\MonthlyComparisonRequest;
use App\Http\Requests\Api\V1\Accounting\ReportCategoryFilterRequest;
use App\Services\Accounting\AccountingReportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;

class AccountingReportController extends Controller
{
    public function __construct(
        private AccountingReportService $accountingReportService
    ) {}

    /**
     * Get accounting overview/dashboard data.
     */
    public function overview(AccountingOverviewRequest $request): JsonResponse
    {
        $overview = $this->accountingReportService->getOverview(
            $request->user()->id,
            $request->validated()
        );

        return response()->success($overview, 'Accounting overview retrieved successfully');
    }

    /**
     * Get expenses breakdown by category.
     */
    public function expensesByCategory(ReportCategoryFilterRequest $request): JsonResponse
    {
        $expenses = $this->accountingReportService->getExpensesByCategory(
            $request->user()->id,
            $request->validated()
        );

        return response()->success($expenses, 'Expenses by category retrieved successfully');
    }

    /**
     * Get expenses breakdown by period.
     */
    public function expensesByPeriod(ExpensesByPeriodRequest $request): JsonResponse
    {
        $periodData = $this->accountingReportService->getExpensesByPeriod(
            $request->user()->id,
            $request->validated()
        );

        return response()->success($periodData, 'Expenses by period retrieved successfully');
    }

    /**
     * Get budget tracking information.
     */
    public function budgetTracking(BudgetTrackingRequest $request): JsonResponse
    {
        $budgetTracking = $this->accountingReportService->getBudgetTracking(
            $request->user()->id,
            $request->validated()
        );

        return response()->success($budgetTracking, 'Budget tracking retrieved successfully');
    }

    /**
     * Get payment methods analysis.
     */
    public function paymentMethodsAnalysis(DateRangeRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $analysis = $this->accountingReportService->getPaymentMethodsAnalysis(
            $request->user()->id,
            $validated['start_date'] ?? null,
            $validated['end_date'] ?? null
        );

        return response()->success($analysis, 'Payment methods analysis retrieved successfully');
    }

    /**
     * Get monthly comparison data.
     */
    public function monthlyComparison(MonthlyComparisonRequest $request): JsonResponse
    {
        $months = $request->validated('months') ?? 6;
        $comparison = $this->accountingReportService->getMonthlyComparison($request->user()->id, $months);

        return response()->success($comparison, 'Monthly comparison retrieved successfully');
    }

    /**
     * Dispatch asynchronous report export job and return status endpoint metadata.
     */
    public function export(ExportReportRequest $request): JsonResponse
    {
        $payload = $this->accountingReportService->queueExport(
            $request->user()->id,
            $request->validated()
        );

        return response()->success($payload, 'Export queued successfully', 202);
    }

    /**
     * Retrieve export status and temporary signed download URL.
     */
    public function exportStatus(string $exportId): JsonResponse
    {
        $payload = $this->accountingReportService->getExportStatus((string) Auth::id(), $exportId);

        if ($payload === null) {
            return $this->notFoundResponse('Export job not found or expired');
        }

        return response()->success($payload, 'Export status retrieved successfully');
    }

    /**
     * Get year-to-date summary.
     */
    public function yearToDateSummary(): JsonResponse
    {
        $summary = $this->accountingReportService->getYearToDateSummary(Auth::id());

        return response()->success($summary, 'Year-to-date summary retrieved successfully');
    }
}

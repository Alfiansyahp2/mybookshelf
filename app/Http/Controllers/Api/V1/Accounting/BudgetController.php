<?php

namespace App\Http\Controllers\Api\V1\Accounting;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Accounting\IndexBudgetExpensesRequest;
use App\Http\Requests\Api\V1\Accounting\IndexBudgetRequest;
use App\Http\Requests\Api\V1\Accounting\StoreBudgetRequest;
use App\Http\Requests\Api\V1\Accounting\TopSpendingCategoriesRequest;
use App\Http\Requests\Api\V1\Accounting\UpdateBudgetRequest;
use App\Http\Resources\Api\V1\Accounting\BudgetResource;
use App\Http\Resources\Api\V1\Accounting\ExpenseResource;
use App\Models\Budget;
use App\Services\Accounting\BudgetService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Gate;

class BudgetController extends Controller
{
    public function __construct(
        private BudgetService $budgetService
    ) {}

    /**
     * Display a paginated listing of budgets.
     */
    public function index(IndexBudgetRequest $request): JsonResponse
    {
        try {
            $validated = $request->validated();

            $filters = [
                'is_active' => $validated['is_active'] ?? null,
                'period' => $validated['period'] ?? null,
                'category_id' => $validated['category_id'] ?? null,
                'sort_by' => $validated['sort_by'] ?? 'created_at',
                'sort_order' => $validated['sort_order'] ?? 'desc',
                'per_page' => $validated['per_page'] ?? 15,
            ];

            $budgets = $this->budgetService->getAllBudgets(Auth::id(), $filters);

            return $this->paginatedSuccess($budgets, BudgetResource::class, 'Budgets retrieved successfully');
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'BudgetController::index failed');
        }
    }

    /**
     * Store a newly created budget.
     */
    public function store(StoreBudgetRequest $request): JsonResponse
    {
        Gate::authorize('create', Budget::class);

        try {
            $budget = $this->budgetService->createBudget($request->validated(), $request->user()->id);

            return response()->success(new BudgetResource($budget), 'Budget created successfully', 201);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'BudgetController::store failed');
        }
    }

    /**
     * Display the specified budget.
     */
    public function show(Budget $budget): JsonResponse
    {
        Gate::authorize('view', $budget);

        $budget->load('category');
        $this->budgetService->hydrateSpentTotals([$budget]);

        return response()->success(
            new BudgetResource($budget),
            'Budget retrieved successfully'
        );
    }

    /**
     * Update the specified budget.
     */
    public function update(UpdateBudgetRequest $request, Budget $budget): JsonResponse
    {
        Gate::authorize('update', $budget);

        try {
            $updated = $this->budgetService->updateBudget($budget->id, $request->validated(), $request->user()->id);

            return response()->success(new BudgetResource($updated), 'Budget updated successfully');
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'BudgetController::update failed');
        }
    }

    /**
     * Remove the specified budget.
     */
    public function destroy(Budget $budget): JsonResponse
    {
        Gate::authorize('delete', $budget);

        try {
            $this->budgetService->deleteBudget($budget->id, Auth::id());

            return response()->success(null, 'Budget deleted successfully');
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'BudgetController::destroy failed');
        }
    }

    /**
     * Get budget progress metrics.
     */
    public function getProgress(Budget $budget): JsonResponse
    {
        Gate::authorize('view', $budget);

        try {
            $progress = $this->budgetService->getBudgetProgress($budget->id, Auth::id());

            return response()->success($progress, 'Budget progress retrieved successfully');
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'BudgetController::getProgress failed');
        }
    }

    /**
     * Get paginated expenses associated with a budget.
     */
    public function getExpenses(IndexBudgetExpensesRequest $request, Budget $budget): JsonResponse
    {
        Gate::authorize('view', $budget);

        try {
            $validated = $request->validated();

            $filters = [
                'start_date' => $validated['start_date'] ?? null,
                'end_date' => $validated['end_date'] ?? null,
                'sort_by' => $validated['sort_by'] ?? 'expense_date',
                'sort_order' => $validated['sort_order'] ?? 'desc',
                'per_page' => $validated['per_page'] ?? 15,
            ];

            $expenses = $this->budgetService->getExpensesForBudget($budget->id, Auth::id(), $filters);

            return $this->paginatedSuccess($expenses, ExpenseResource::class, 'Budget expenses retrieved successfully');
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'BudgetController::getExpenses failed');
        }
    }

    /**
     * Reset budget period.
     */
    public function resetPeriod(Budget $budget): JsonResponse
    {
        Gate::authorize('update', $budget);

        try {
            $resetBudget = $this->budgetService->resetBudgetPeriod($budget->id, Auth::id());

            return response()->success(new BudgetResource($resetBudget), 'Budget period reset successfully');
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'BudgetController::resetPeriod failed');
        }
    }

    /**
     * Check all active budget alerts for user.
     */
    public function checkAlerts(): JsonResponse
    {
        try {
            $alerts = $this->budgetService->checkBudgetAlerts(Auth::id());

            return response()->success($alerts, 'Budget alerts checked successfully');
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'BudgetController::checkAlerts failed');
        }
    }

    /**
     * Get budget summary for dashboard.
     */
    public function getSummary(): JsonResponse
    {
        try {
            $summary = $this->budgetService->getBudgetSummary(Auth::id());

            return response()->success($summary, 'Budget summary retrieved successfully');
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'BudgetController::getSummary failed');
        }
    }

    /**
     * Get top spending categories.
     */
    public function getTopSpendingCategories(TopSpendingCategoriesRequest $request): JsonResponse
    {
        try {
            $validated = $request->validated();

            $topCategories = $this->budgetService->getTopSpendingCategories(
                $request->user()->id,
                $validated['start_date'] ?? null,
                $validated['end_date'] ?? null,
                $validated['limit'] ?? 5
            );

            return response()->success($topCategories, 'Top spending categories retrieved successfully');
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'BudgetController::getTopSpendingCategories failed');
        }
    }

    /**
     * Get budget performance trends.
     */
    public function getPerformanceTrends(Budget $budget): JsonResponse
    {
        Gate::authorize('view', $budget);

        try {
            $trends = $this->budgetService->getBudgetPerformanceTrends($budget->id, Auth::id());

            return response()->success($trends, 'Budget performance trends retrieved successfully');
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'BudgetController::getPerformanceTrends failed');
        }
    }
}

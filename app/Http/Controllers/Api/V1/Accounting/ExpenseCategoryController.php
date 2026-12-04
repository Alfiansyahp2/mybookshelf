<?php

namespace App\Http\Controllers\Api\V1\Accounting;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Accounting\IndexExpenseCategoryRequest;
use App\Http\Requests\Api\V1\Accounting\StoreExpenseCategoryRequest;
use App\Http\Requests\Api\V1\Accounting\UpdateExpenseCategoryRequest;
use App\Http\Resources\Api\V1\Accounting\ExpenseCategoryResource;
use App\Http\Resources\Api\V1\Accounting\ExpenseResource;
use App\Models\ExpenseCategory;
use App\Services\Accounting\ExpenseCategoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Gate;

class ExpenseCategoryController extends Controller
{
    public function __construct(
        private ExpenseCategoryService $expenseCategoryService
    ) {}

    /**
     * Display a listing of expense categories.
     */
    public function index(IndexExpenseCategoryRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $categories = $this->expenseCategoryService->listForUser(Auth::id(), [
            'is_default' => $validated['is_default'] ?? null,
            'sort_by' => $validated['sort_by'] ?? 'name',
            'sort_order' => $validated['sort_order'] ?? 'asc',
        ]);

        return response()->success(
            ExpenseCategoryResource::collection($categories),
            'Expense categories retrieved successfully'
        );
    }

    /**
     * Store a newly created expense category.
     */
    public function store(StoreExpenseCategoryRequest $request): JsonResponse
    {
        Gate::authorize('create', ExpenseCategory::class);

        $category = $this->expenseCategoryService->createForUser(
            $request->user()->id,
            $request->validated()
        );

        return response()->success(
            new ExpenseCategoryResource($category),
            'Expense category created successfully',
            201
        );
    }

    /**
     * Display the specified expense category.
     */
    public function show(Request $request, ExpenseCategory $category): JsonResponse
    {
        Gate::authorize('view', $category);

        $limit = max(1, min($request->integer('per_page', 50), 100));

        $category
            ->loadSum('expenses as total_expenses', 'amount_base_currency')
            ->load([
                'expenses' => fn ($query) => $query->latest('expense_date')->limit($limit),
                'budgets' => fn ($query) => $query->latest('created_at')->limit($limit),
            ]);

        return response()->success(
            new ExpenseCategoryResource($category),
            'Expense category retrieved successfully'
        );
    }

    /**
     * Update the specified expense category.
     */
    public function update(UpdateExpenseCategoryRequest $request, ExpenseCategory $category): JsonResponse
    {
        Gate::authorize('update', $category);

        $updated = $this->expenseCategoryService->updateCategory($category, $request->validated());

        return response()->success(
            new ExpenseCategoryResource($updated),
            'Expense category updated successfully'
        );
    }

    /**
     * Remove the specified expense category.
     */
    public function destroy(ExpenseCategory $category): JsonResponse
    {
        Gate::authorize('delete', $category);

        try {
            $this->expenseCategoryService->deleteCategory($category);

            return response()->success(null, 'Expense category deleted successfully');
        } catch (\InvalidArgumentException $e) {
            return response()->error($e->getMessage(), null, 422);
        }
    }

    /**
     * Get default expense category definitions.
     */
    public function getDefaultCategories(): JsonResponse
    {
        return response()->success(
            $this->expenseCategoryService->getDefaultDefinitions(),
            'Default expense categories retrieved successfully'
        );
    }

    /**
     * Initialize default categories for user when none exist yet.
     */
    public function initializeDefaults(): JsonResponse
    {
        try {
            $categories = $this->expenseCategoryService->initializeDefaultsForUser(Auth::id());

            return response()->success(
                ExpenseCategoryResource::collection($categories),
                'Default expense categories initialized successfully',
                201
            );
        } catch (\InvalidArgumentException $e) {
            return response()->error($e->getMessage(), null, 422);
        }
    }

    /**
     * Get spending statistics for an expense category.
     */
    public function getStatistics(ExpenseCategory $category): JsonResponse
    {
        Gate::authorize('view', $category);

        $statistics = $this->expenseCategoryService->getStatistics($category);
        $statistics['recent_expenses'] = ExpenseResource::collection($statistics['recent_expenses'])->resolve(request());

        return response()->success($statistics, 'Category statistics retrieved successfully');
    }
}

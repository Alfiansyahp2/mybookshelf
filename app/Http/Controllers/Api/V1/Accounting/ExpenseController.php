<?php

namespace App\Http\Controllers\Api\V1\Accounting;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Accounting\ConvertExpenseCurrencyRequest;
use App\Http\Requests\Api\V1\Accounting\DateRangeRequest;
use App\Http\Requests\Api\V1\Accounting\IndexExpenseRequest;
use App\Http\Requests\Api\V1\Accounting\StoreExpenseRequest;
use App\Http\Requests\Api\V1\Accounting\UpdateExpenseRequest;
use App\Http\Requests\Api\V1\Accounting\UploadExpenseReceiptRequest;
use App\Http\Resources\Api\V1\Accounting\ExpenseResource;
use App\Models\Expense;
use App\Services\Accounting\CurrencyRateService;
use App\Services\Accounting\ExpenseService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Gate;

class ExpenseController extends Controller
{
    public function __construct(
        private ExpenseService $expenseService,
        private CurrencyRateService $currencyRateService
    ) {}

    /**
     * Display a paginated listing of expenses.
     */
    public function index(IndexExpenseRequest $request): JsonResponse
    {
        try {
            $validated = $request->validated();

            $filters = [
                'category_id' => $validated['category_id'] ?? null,
                'payment_method' => $validated['payment_method'] ?? null,
                'status' => $validated['status'] ?? null,
                'book_id' => $validated['book_id'] ?? null,
                'start_date' => $validated['start_date'] ?? null,
                'end_date' => $validated['end_date'] ?? null,
                'is_recurring' => $validated['is_recurring'] ?? null,
                'sort_by' => $validated['sort_by'] ?? 'expense_date',
                'sort_order' => $validated['sort_order'] ?? 'desc',
                'per_page' => $validated['per_page'] ?? 15,
            ];

            $expenses = $this->expenseService->getAllExpenses($filters, Auth::id());

            return $this->paginatedSuccess($expenses, ExpenseResource::class, 'Expenses retrieved successfully');
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'ExpenseController::index failed');
        }
    }

    /**
     * Store a newly created expense.
     */
    public function store(StoreExpenseRequest $request): JsonResponse
    {
        Gate::authorize('create', Expense::class);

        try {
            $expense = $this->expenseService->createExpense($request->validated(), $request->user()->id);

            return response()->success(new ExpenseResource($expense), 'Expense created successfully', 201);
        } catch (\InvalidArgumentException $e) {
            return response()->error($e->getMessage(), ['receipt_data' => [$e->getMessage()]], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'ExpenseController::store failed');
        }
    }

    /**
     * Display the specified expense.
     */
    public function show(Expense $expense): JsonResponse
    {
        Gate::authorize('view', $expense);

        return response()->success(
            new ExpenseResource($expense->load(['category', 'book'])),
            'Expense retrieved successfully'
        );
    }

    /**
     * Update the specified expense.
     */
    public function update(UpdateExpenseRequest $request, Expense $expense): JsonResponse
    {
        Gate::authorize('update', $expense);

        try {
            $updated = $this->expenseService->updateExpense($expense->id, $request->validated(), $request->user()->id);

            return response()->success(new ExpenseResource($updated), 'Expense updated successfully');
        } catch (\InvalidArgumentException $e) {
            return response()->error($e->getMessage(), ['receipt_data' => [$e->getMessage()]], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'ExpenseController::update failed');
        }
    }

    /**
     * Remove the specified expense.
     */
    public function destroy(Expense $expense): JsonResponse
    {
        Gate::authorize('delete', $expense);

        try {
            $this->expenseService->deleteExpense($expense->id, Auth::id());

            return response()->success(null, 'Expense deleted successfully');
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'ExpenseController::destroy failed');
        }
    }

    /**
     * Upload receipt for expense.
     */
    public function uploadReceipt(UploadExpenseReceiptRequest $request, Expense $expense): JsonResponse
    {
        Gate::authorize('update', $expense);

        try {
            $updated = $this->expenseService->uploadReceipt(
                $expense->id,
                $request->validated(),
                $request->user()->id,
                $request->file('receipt')
            );

            return response()->success(new ExpenseResource($updated), 'Receipt uploaded successfully');
        } catch (\InvalidArgumentException $e) {
            return response()->error($e->getMessage(), ['receipt' => [$e->getMessage()]], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'ExpenseController::uploadReceipt failed');
        }
    }

    /**
     * Get receipt for expense.
     */
    public function getReceipt(Expense $expense): JsonResponse
    {
        Gate::authorize('view', $expense);

        try {
            $receipt = $this->expenseService->getReceipt($expense->id, Auth::id());

            return response()->success($receipt, 'Receipt retrieved successfully');
        } catch (\Exception $e) {
            if ($e->getMessage() === 'No receipt found for this expense') {
                return $this->notFoundResponse('No receipt found for this expense');
            }

            return $this->serverErrorResponse($e, 'ExpenseController::getReceipt failed');
        }
    }

    /**
     * Duplicate an expense.
     */
    public function duplicate(Expense $expense): JsonResponse
    {
        Gate::authorize('update', $expense);

        try {
            $duplicated = $this->expenseService->duplicateExpense($expense->id, Auth::id());

            return response()->success(new ExpenseResource($duplicated), 'Expense duplicated successfully', 201);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'ExpenseController::duplicate failed');
        }
    }

    /**
     * Convert currency for expense.
     */
    public function convertCurrency(ConvertExpenseCurrencyRequest $request, Expense $expense): JsonResponse
    {
        Gate::authorize('view', $expense);

        try {
            $conversion = $this->currencyRateService->convertAmount(
                (float) $expense->amount,
                $expense->currency,
                $request->validated('target_currency'),
                Auth::id()
            );

            return response()->success($conversion, 'Currency converted successfully');
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'ExpenseController::convertCurrency failed');
        }
    }

    /**
     * Get expenses grouped by category.
     */
    public function getByCategory(DateRangeRequest $request): JsonResponse
    {
        try {
            $validated = $request->validated();

            $expenses = $this->expenseService->getExpensesByCategory(
                $request->user()->id,
                $validated['start_date'] ?? null,
                $validated['end_date'] ?? null
            );

            return response()->success($expenses, 'Expenses by category retrieved successfully');
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'ExpenseController::getByCategory failed');
        }
    }

    /**
     * Get total expenses summary.
     */
    public function getTotalExpenses(DateRangeRequest $request): JsonResponse
    {
        try {
            $validated = $request->validated();

            $total = $this->expenseService->getTotalExpenses(
                $request->user()->id,
                $validated['start_date'] ?? null,
                $validated['end_date'] ?? null
            );

            return response()->success([
                'total_expenses' => $total,
                'formatted' => 'Rp '.number_format($total, 2, ',', '.'),
                'period' => [
                    'start_date' => $validated['start_date'] ?? null,
                    'end_date' => $validated['end_date'] ?? null,
                ],
            ], 'Total expenses retrieved successfully');
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'ExpenseController::getTotalExpenses failed');
        }
    }

    /**
     * Mark expense as paid.
     */
    public function markAsPaid(Expense $expense): JsonResponse
    {
        Gate::authorize('update', $expense);

        try {
            $updated = $this->expenseService->updateExpense($expense->id, [
                'status' => 'completed',
            ], Auth::id());

            return response()->success(new ExpenseResource($updated), 'Expense marked as paid successfully');
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'ExpenseController::markAsPaid failed');
        }
    }

    /**
     * Send payment reminder for expense.
     */
    public function sendReminder(Expense $expense): JsonResponse
    {
        Gate::authorize('update', $expense);

        try {
            $updated = $this->expenseService->sendReminder($expense, Auth::id());

            return response()->success(new ExpenseResource($updated), 'Payment reminder sent successfully');
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'ExpenseController::sendReminder failed');
        }
    }
}

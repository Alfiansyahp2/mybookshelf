<?php

namespace App\Http\Requests\Api\V1\Accounting;

use App\Http\Requests\Api\V1\ApiFormRequest;
use Illuminate\Validation\Rule;

class IndexExpenseRequest extends ApiFormRequest
{
    protected function prepareForValidation(): void
    {
        $this->normalizeBooleanQueryFields(['is_recurring']);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'category_id' => 'nullable|uuid',
            'book_id' => 'nullable|uuid',
            'payment_method' => 'nullable|in:cash,transfer,e-wallet,credit_card',
            'status' => 'nullable|in:pending,completed,cancelled',
            'start_date' => 'nullable|date',
            'end_date' => 'nullable|date|after_or_equal:start_date',
            'is_recurring' => 'nullable|boolean',
            'sort_by' => [
                'nullable',
                'string',
                Rule::in(['expense_date', 'amount', 'amount_base_currency', 'title', 'created_at', 'updated_at']),
            ],
            'sort_order' => ['nullable', 'string', Rule::in(['asc', 'desc'])],
            'per_page' => 'nullable|integer|min:1|max:100',
            'page' => 'nullable|integer|min:1',
        ];
    }
}

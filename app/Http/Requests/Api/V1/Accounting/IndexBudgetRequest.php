<?php

namespace App\Http\Requests\Api\V1\Accounting;

use App\Http\Requests\Api\V1\ApiFormRequest;
use Illuminate\Validation\Rule;

class IndexBudgetRequest extends ApiFormRequest
{
    protected function prepareForValidation(): void
    {
        $this->normalizeBooleanQueryFields(['is_active']);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'is_active' => 'nullable|boolean',
            'period' => 'nullable|in:daily,weekly,monthly,yearly',
            'category_id' => 'nullable|uuid',
            'sort_by' => [
                'nullable',
                'string',
                Rule::in(['created_at', 'updated_at', 'name', 'amount', 'amount_base_currency', 'start_date', 'end_date', 'period']),
            ],
            'sort_order' => ['nullable', 'string', Rule::in(['asc', 'desc'])],
            'per_page' => 'nullable|integer|min:1|max:100',
            'page' => 'nullable|integer|min:1',
        ];
    }
}

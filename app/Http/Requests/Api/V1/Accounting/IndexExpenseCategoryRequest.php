<?php

namespace App\Http\Requests\Api\V1\Accounting;

use App\Http\Requests\Api\V1\ApiFormRequest;
use Illuminate\Validation\Rule;

class IndexExpenseCategoryRequest extends ApiFormRequest
{
    protected function prepareForValidation(): void
    {
        $this->normalizeBooleanQueryFields(['is_default']);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'is_default' => 'nullable|boolean',
            'sort_by' => [
                'nullable',
                'string',
                Rule::in(['name', 'created_at', 'updated_at', 'monthly_budget', 'is_default']),
            ],
            'sort_order' => ['nullable', 'string', Rule::in(['asc', 'desc'])],
            'per_page' => 'nullable|integer|min:1|max:100',
            'page' => 'nullable|integer|min:1',
        ];
    }
}

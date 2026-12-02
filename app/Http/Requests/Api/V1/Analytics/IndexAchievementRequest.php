<?php

namespace App\Http\Requests\Api\V1\Analytics;

use App\Http\Requests\Api\V1\ApiFormRequest;
use Illuminate\Validation\Rule;

class IndexAchievementRequest extends ApiFormRequest
{
    protected function prepareForValidation(): void
    {
        $this->normalizeBooleanQueryFields(['unlocked']);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'category' => ['nullable', 'string', Rule::in(['reading', 'collection', 'streak', 'variety', 'special'])],
            'unlocked' => ['nullable', 'boolean'],
        ];
    }
}

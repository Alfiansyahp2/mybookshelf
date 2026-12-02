<?php

namespace App\Http\Requests\Api\V1\Analytics;

use App\Http\Requests\Api\V1\ApiFormRequest;

class StatisticsIndexRequest extends ApiFormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'year' => ['nullable', 'integer', 'min:1900', 'max:2100'],
        ];
    }
}

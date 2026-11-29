<?php

namespace App\Http\Requests\Api\V1\Accounting;

use App\Http\Requests\Api\V1\ApiFormRequest;

class UploadExpenseReceiptRequest extends ApiFormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'receipt' => 'required_without:data|file|mimes:jpeg,jpg,png,webp,pdf|max:10240',
            'data' => 'required_without:receipt|string|max:14680064',
            'mime_type' => 'nullable|string|in:image/jpeg,image/jpg,image/png,image/webp,application/pdf',
            'filename' => 'nullable|string|max:255',
        ];
    }
}

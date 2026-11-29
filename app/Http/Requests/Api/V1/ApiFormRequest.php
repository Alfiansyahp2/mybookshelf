<?php

namespace App\Http\Requests\Api\V1;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Exists;

abstract class ApiFormRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Build a Rule::exists scoped to the authenticated user's records.
     */
    protected function ownedRule(string $table): Exists
    {
        return Rule::exists($table, 'id')->where(
            'user_id',
            $this->user()?->id
        );
    }

    /**
     * Validate UUID format with bail before hitting PostgreSQL ownership lookups.
     *
     * @return list<string|Exists>
     */
    protected function ownedUuidRule(string $table, bool $required = false): array
    {
        return [
            'bail',
            $required ? 'required' : 'nullable',
            'uuid',
            $this->ownedRule($table),
        ];
    }

    /**
     * Convert string boolean query flags ("true"/"false") before boolean validation.
     *
     * @param  list<string>  $fields
     */
    protected function normalizeBooleanQueryFields(array $fields): void
    {
        $normalized = [];

        foreach ($fields as $field) {
            if (! $this->has($field)) {
                continue;
            }

            $raw = $this->input($field);
            if ($raw === '' || $raw === null) {
                $normalized[$field] = null;

                continue;
            }

            if (is_string($raw)) {
                $lower = strtolower(trim($raw));
                if ($lower === 'true' || $lower === 'false') {
                    $normalized[$field] = $lower === 'true';
                }
            }
        }

        if ($normalized !== []) {
            $this->merge($normalized);
        }
    }

    /**
     * Reusable hex color validation rules.
     *
     * @return list<string>
     */
    protected function hexColorRule(): array
    {
        return ['nullable', 'string', 'regex:/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/'];
    }
}

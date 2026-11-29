<?php

namespace App\Http\Resources\Api\V1\Accounting;

use App\Http\Resources\Api\V1\Concerns\FormatsDates;
use App\Models\Budget;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Budget
 */
class BudgetResource extends JsonResource
{
    use FormatsDates;

    /**
     * Transform a budget model into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $totalSpent = round($this->total_spent, 2);
        $remainingAmount = round($this->remaining_amount, 2);
        $usagePercentage = round($this->usage_percentage, 2);

        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'category_id' => $this->category_id,
            'name' => $this->name,
            'description' => $this->description,
            'amount' => (float) $this->amount,
            'currency' => $this->currency,
            'amount_base_currency' => (float) $this->amount_base_currency,
            'period' => $this->period,
            'start_date' => $this->toIso8601($this->start_date),
            'end_date' => $this->toIso8601($this->end_date),
            'alert_threshold' => (float) $this->alert_threshold,
            'is_active' => (bool) $this->is_active,
            'total_spent' => $totalSpent,
            'remaining_amount' => $remainingAmount,
            'usage_percentage' => $usagePercentage,
            'status' => $this->status,
            'is_exceeded' => $this->isExceeded(),
            'is_at_threshold' => $this->isAtAlertThreshold(),
            'formatted_amount' => $this->formatted_amount,
            'formatted_spent' => $this->formatted_spent,
            'formatted_remaining' => $this->formatted_remaining,
            'category' => $this->whenLoaded('category', fn () => new ExpenseCategoryResource($this->category)),
            'created_at' => $this->toIso8601($this->created_at),
            'updated_at' => $this->toIso8601($this->updated_at),
            'deleted_at' => $this->toIso8601($this->deleted_at),
        ];
    }
}

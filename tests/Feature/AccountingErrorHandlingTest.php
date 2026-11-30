<?php

namespace Tests\Feature;

use App\Jobs\ExportAccountingReportJob;
use App\Models\Book;
use App\Models\Expense;
use App\Models\ExpenseCategory;
use App\Models\ReadingSession;
use App\Models\User;
use App\Services\Accounting\AccountingReportService;
use App\Services\Accounting\BudgetService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AccountingErrorHandlingTest extends TestCase
{
    use RefreshDatabase;

    public function test_controllers_return_accurate_http_error_status_codes(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $fakeUuid = Str::uuid()->toString();

        // 404 responses should carry HTTP 404 (not 400)
        $this->getJson("/api/v1/accounting/expenses/{$fakeUuid}")
            ->assertStatus(404)
            ->assertJsonPath('success', false);

        $this->getJson("/api/v1/accounting/budgets/{$fakeUuid}")
            ->assertStatus(404)
            ->assertJsonPath('success', false);

        $this->getJson("/api/v1/accounting/categories/{$fakeUuid}")
            ->assertStatus(404)
            ->assertJsonPath('success', false);

        $this->getJson('/api/v1/accounting/currency/rates/current?from_currency=ZZZ')
            ->assertStatus(404)
            ->assertJsonPath('success', false);

        $this->getJson("/api/v1/books/{$fakeUuid}/expenses")
            ->assertStatus(404)
            ->assertJsonPath('success', false);

        // 422 validation errors should carry HTTP 422 with errors object
        $this->postJson('/api/v1/accounting/expenses', [])
            ->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonStructure(['errors' => ['title', 'amount']]);

        $this->postJson('/api/v1/accounting/budgets', [])
            ->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonStructure(['errors' => ['name', 'amount']]);

        // 403 when deleting default category
        $this->postJson('/api/v1/accounting/categories/initialize-defaults')
            ->assertStatus(201);

        $defaultCategory = ExpenseCategory::forUser($user->id)->where('is_default', true)->firstOrFail();

        $this->deleteJson("/api/v1/accounting/categories/{$defaultCategory->id}")
            ->assertStatus(403)
            ->assertJsonPath('success', false);

        // Re-initializing defaults returns 422
        $this->postJson('/api/v1/accounting/categories/initialize-defaults')
            ->assertStatus(422)
            ->assertJsonPath('success', false);
    }

    public function test_pausing_ended_reading_session_returns_400(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $book = Book::create([
            'id' => Str::uuid()->toString(),
            'user_id' => $user->id,
            'title' => 'Session Book',
            'author' => 'Author',
            'pages' => 100,
        ]);

        $session = ReadingSession::create([
            'id' => Str::uuid()->toString(),
            'user_id' => $user->id,
            'book_id' => $book->id,
            'start_time' => now()->subMinutes(30),
            'end_time' => now(),
            'start_page' => 0,
            'end_page' => 20,
            'duration' => 1800,
        ]);

        $this->patchJson("/api/v1/reading-sessions/{$session->id}", [
            'end_time' => now()->toIso8601String(),
            'end_page' => 25,
        ])->assertStatus(200);

        $this->patchJson("/api/v1/books/{$book->id}/reading-sessions/{$session->id}/pause", [
            'is_paused' => true,
        ])->assertStatus(400)
            ->assertJsonPath('success', false);
    }

    public function test_unhandled_exceptions_in_cleaned_controllers_render_sanitized_500_without_try_catch(): void
    {
        Config::set('app.debug', false);

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->mock(BudgetService::class)
            ->shouldReceive('getAllBudgets')
            ->once()
            ->andThrow(new \RuntimeException('Sensitive database connection string secret'));

        $response = $this->getJson('/api/v1/accounting/budgets');
        $response->assertStatus(500)
            ->assertJsonPath('success', false)
            ->assertJsonPath('message', 'An unexpected error occurred');

        $encoded = json_encode($response->json());
        $this->assertArrayNotHasKey('trace', $response->json());
        $this->assertStringNotContainsString('Sensitive database connection string secret', $encoded ?: '');
    }

    public function test_expense_without_receipt_returns_404_via_exception_renderer(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $expense = Expense::create([
            'id' => Str::uuid()->toString(),
            'user_id' => $user->id,
            'title' => 'Book Without Receipt',
            'amount' => 150000,
            'currency' => 'IDR',
            'amount_base_currency' => 150000,
            'exchange_rate' => 1.0,
            'payment_method' => 'cash',
            'expense_date' => now()->toDateString(),
            'status' => 'completed',
        ]);

        $this->getJson("/api/v1/accounting/expenses/{$expense->id}/receipt")
            ->assertStatus(404)
            ->assertJsonPath('success', false);
    }

    public function test_accounting_report_service_orchestrates_export_queue_and_status_lookup(): void
    {
        Queue::fake();

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->postJson('/api/v1/accounting/reports/export', [
            'report_type' => 'overview',
            'format' => 'csv',
        ]);

        $response->assertStatus(202)
            ->assertJsonPath('data.status', 'queued')
            ->assertJsonPath('data.report_type', 'overview')
            ->assertJsonPath('data.format', 'csv');

        $exportId = (string) $response->json('data.export_id');
        $this->assertNotEmpty($exportId);

        Queue::assertPushed(
            ExportAccountingReportJob::class,
            fn (ExportAccountingReportJob $job) => $job->userId === $user->id && $job->exportId === $exportId
        );

        /** @var AccountingReportService $service */
        $service = app(AccountingReportService::class);
        $cached = $service->getExportStatus($user->id, $exportId);
        $this->assertIsArray($cached);
        $this->assertSame('queued', $cached['status']);

        $this->getJson("/api/v1/accounting/reports/exports/{$exportId}")
            ->assertStatus(200)
            ->assertJsonPath('data.export_id', $exportId)
            ->assertJsonPath('data.status', 'queued');

        Cache::forget(ExportAccountingReportJob::cacheKey($user->id, $exportId));

        $this->getJson("/api/v1/accounting/reports/exports/{$exportId}")
            ->assertStatus(404)
            ->assertJsonPath('success', false);
    }
}

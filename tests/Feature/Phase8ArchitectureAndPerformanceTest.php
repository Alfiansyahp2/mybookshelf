<?php

namespace Tests\Feature;

use App\Events\BookFinished;
use App\Models\Book;
use App\Models\Budget;
use App\Models\Collection as BookCollection;
use App\Models\Expense;
use App\Models\ExpenseCategory;
use App\Models\ReadingSession;
use App\Models\User;
use App\Services\Accounting\BudgetService;
use App\Services\Analytics\DashboardAnalyticsService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class Phase8ArchitectureAndPerformanceTest extends TestCase
{
    use RefreshDatabase;

    private function seedBudgetsAndCategories(User $user, int $count): void
    {
        $start = now()->startOfMonth()->toDateString();
        $end = now()->endOfMonth()->toDateString();

        for ($i = 1; $i <= $count; $i++) {
            $category = ExpenseCategory::create([
                'id' => Str::uuid()->toString(),
                'user_id' => $user->id,
                'name' => "Category {$i}",
                'color' => '#8B5A2B',
                'monthly_budget' => 200000,
                'budget_currency' => 'IDR',
            ]);

            Budget::create([
                'id' => Str::uuid()->toString(),
                'user_id' => $user->id,
                'category_id' => $category->id,
                'name' => "Budget {$i}",
                'amount' => 100000,
                'currency' => 'IDR',
                'amount_base_currency' => 100000,
                'period' => 'monthly',
                'start_date' => $start,
                'end_date' => $end,
                'alert_threshold' => 80,
                'is_active' => true,
            ]);

            Expense::create([
                'id' => Str::uuid()->toString(),
                'user_id' => $user->id,
                'category_id' => $category->id,
                'title' => "Expense {$i}",
                'amount' => 45000 * $i,
                'currency' => 'IDR',
                'amount_base_currency' => 45000 * $i,
                'exchange_rate' => 1,
                'payment_method' => 'cash',
                'expense_date' => now()->startOfMonth()->addDay(),
                'status' => 'completed',
            ]);
        }
    }

    public function test_budgets_and_categories_endpoints_execute_in_constant_query_count_without_n_plus_one(): void
    {
        $userSmall = User::factory()->create();
        $userLarge = User::factory()->create();

        $this->seedBudgetsAndCategories($userSmall, 2);
        $this->seedBudgetsAndCategories($userLarge, 8);

        Sanctum::actingAs($userSmall);
        DB::flushQueryLog();
        DB::enableQueryLog();
        $smallBudgetsResponse = $this->getJson('/api/v1/accounting/budgets?per_page=15')->assertOk();
        $smallBudgetsQueries = count(DB::getQueryLog());

        DB::flushQueryLog();
        $smallCategoriesResponse = $this->getJson('/api/v1/accounting/categories')->assertOk();
        $smallCategoriesQueries = count(DB::getQueryLog());

        Sanctum::actingAs($userLarge);
        DB::flushQueryLog();
        $largeBudgetsResponse = $this->getJson('/api/v1/accounting/budgets?per_page=15')->assertOk();
        $largeBudgetsQueries = count(DB::getQueryLog());

        DB::flushQueryLog();
        $largeCategoriesResponse = $this->getJson('/api/v1/accounting/categories')->assertOk();
        $largeCategoriesQueries = count(DB::getQueryLog());
        DB::disableQueryLog();

        $this->assertSame($smallBudgetsQueries, $largeBudgetsQueries, 'Budgets endpoint query count must stay O(1).');
        $this->assertLessThanOrEqual(5, $largeBudgetsQueries);

        $this->assertSame($smallCategoriesQueries, $largeCategoriesQueries, 'Categories endpoint query count must stay O(1).');
        $this->assertLessThanOrEqual(2, $largeCategoriesQueries);

        $smallBudgetsResponse->assertJsonStructure([
            'success',
            'data' => [
                'data' => [
                    '*' => [
                        'id',
                        'name',
                        'amount',
                        'amount_base_currency',
                        'period',
                        'start_date',
                        'end_date',
                        'total_spent',
                        'remaining_amount',
                        'usage_percentage',
                        'status',
                        'is_exceeded',
                        'is_at_threshold',
                        'formatted_amount',
                        'formatted_spent',
                        'formatted_remaining',
                    ],
                ],
            ],
        ]);

        // Verify Budget 1 & Budget 3 in 8-item dataset got accurate batch-computed metrics
        $largeItems = collect($largeBudgetsResponse->json('data.data'))->keyBy('name');
        $this->assertEquals(45000.0, $largeItems['Budget 1']['total_spent']);
        $this->assertSame('healthy', $largeItems['Budget 1']['status']);
        $this->assertEquals(90000.0, $largeItems['Budget 2']['total_spent']);
        $this->assertSame('warning', $largeItems['Budget 2']['status']);
        $this->assertEquals(135000.0, $largeItems['Budget 3']['total_spent']);
        $this->assertSame('exceeded', $largeItems['Budget 3']['status']);

        $largeCategories = collect($largeCategoriesResponse->json('data'))->keyBy('name');
        $this->assertEquals(90000.0, $largeCategories['Category 2']['total_expenses']);
    }

    public function test_budgets_table_supports_decimal_14_2_and_pure_model_getter_issues_zero_queries(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->postJson('/api/v1/accounting/budgets', [
            'name' => 'Large Annual Library Fund',
            'amount' => 1500000000.50,
            'currency' => 'IDR',
            'period' => 'yearly',
            'start_date' => now()->startOfYear()->toDateString(),
            'end_date' => now()->endOfYear()->toDateString(),
        ])->assertStatus(201);

        $this->assertEquals(1500000000.50, (float) $response->json('data.amount'));

        $rawBudget = Budget::findOrFail($response->json('data.id'));
        DB::flushQueryLog();
        DB::enableQueryLog();
        $unhydratedSpent = $rawBudget->total_spent;
        $queriesRun = count(DB::getQueryLog());
        DB::disableQueryLog();

        $this->assertSame(0.0, $unhydratedSpent);
        $this->assertSame(0, $queriesRun);

        app(BudgetService::class)->hydrateSpentTotals([$rawBudget]);
        $this->assertSame(0.0, $rawBudget->total_spent);
    }

    public function test_finishing_book_via_session_or_event_updates_collection_progress_and_respects_book_observer_guard(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $collection = BookCollection::create([
            'id' => Str::uuid()->toString(),
            'user_id' => $user->id,
            'name' => 'Systems Reading List',
            'color' => '#7A5C42',
            'progress' => 0,
        ]);

        // Create USD priced book without seeded CurrencyRate -> should use CurrencyRateService fallback (15,000), not 1:1
        $bookA = Book::create([
            'id' => Str::uuid()->toString(),
            'user_id' => $user->id,
            'title' => 'Systems Performance',
            'author' => 'Brendan Gregg',
            'pages' => 100,
            'status' => 'reading',
            'current_page' => 10,
            'purchase_price' => 10,
            'purchase_currency' => 'USD',
            'purchase_date' => now()->toDateString(),
        ]);

        $bookB = Book::create([
            'id' => Str::uuid()->toString(),
            'user_id' => $user->id,
            'title' => 'Designing Data-Intensive Applications',
            'author' => 'Martin Kleppmann',
            'pages' => 200,
            'status' => 'unread',
        ]);

        $syncedExpense = Expense::where('book_id', $bookA->id)->firstOrFail();
        $this->assertEquals(150000.0, (float) $syncedExpense->amount_base_currency);
        $this->assertEquals(15000.0, (float) $syncedExpense->exchange_rate);

        // Customize expense title directly, then toggle favorite on book -> BookObserver guard must skip re-sync
        $syncedExpense->update(['title' => 'Manually Renamed Book Expense']);
        $this->patchJson("/api/v1/books/{$bookA->id}/favorite")->assertOk();
        $this->assertSame('Manually Renamed Book Expense', $syncedExpense->fresh()->title);

        $collection->books()->attach([$bookA->id, $bookB->id]);

        // End active reading session at 100% -> BookFinished listener updates collection progress to 50%
        $session = ReadingSession::create([
            'id' => Str::uuid()->toString(),
            'user_id' => $user->id,
            'book_id' => $bookA->id,
            'start_time' => now()->subMinutes(30),
            'start_page' => 10,
        ]);

        $this->putJson("/api/v1/books/{$bookA->id}/reading-sessions/{$session->id}/end", [
            'end_page' => 100,
        ])->assertOk();

        $this->assertEquals(50.0, (float) $collection->fresh()->progress);

        // Mark second book finished -> collection progress reaches 100%
        $bookB->update(['status' => 'finished']);
        BookFinished::dispatch($bookB->fresh());

        $this->assertEquals(100.0, (float) $collection->fresh()->progress);
    }

    public function test_dashboard_normalizes_cdn_cover_urls_and_private_receipt_is_hidden_and_safe_streamed(): void
    {
        Config::set('filesystems.media_cdn_url', 'https://cdn.books.example.test');
        Config::set('filesystems.private_media_disk', 'local');
        Storage::fake('local');

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        Book::create([
            'id' => Str::uuid()->toString(),
            'user_id' => $user->id,
            'title' => 'Refactoring',
            'author' => 'Martin Fowler',
            'pages' => 400,
            'status' => 'finished',
            'cover_image' => 'book-covers/refactoring.webp',
            'finished_date' => now(),
            'date_added' => now(),
            'last_modified' => now(),
        ]);

        Cache::forget(DashboardAnalyticsService::cacheKey($user->id));

        $dashboard = $this->getJson('/api/v1/analytics/dashboard')->assertOk()->json('data');

        $this->assertSame('https://cdn.books.example.test/book-covers/refactoring.webp', $dashboard['top_read_books'][0]['coverImage'] ?? null);
        $this->assertSame('https://cdn.books.example.test/book-covers/refactoring.webp', $dashboard['recent_books'][0]['coverImage'] ?? null);
        $this->assertSame('https://cdn.books.example.test/book-covers/refactoring.webp', $dashboard['recently_finished'][0]['coverImage'] ?? null);

        // Private PDF receipt key is never leaked on ExpenseResource & streams as attachment + nosniff
        $receiptKey = "receipts/{$user->id}/invoice.pdf";
        Storage::disk('local')->put($receiptKey, "%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF");

        $expense = Expense::create([
            'id' => Str::uuid()->toString(),
            'user_id' => $user->id,
            'title' => 'Book Invoice',
            'amount' => 120000,
            'currency' => 'IDR',
            'amount_base_currency' => 120000,
            'exchange_rate' => 1,
            'payment_method' => 'transfer',
            'expense_date' => now(),
            'receipt_path' => $receiptKey,
            'receipt_mime_type' => 'application/pdf',
            'receipt_filename' => 'invoice.pdf',
            'status' => 'completed',
        ]);

        $expensePayload = $this->getJson("/api/v1/accounting/expenses/{$expense->id}")
            ->assertOk()
            ->json('data');
        $this->assertArrayNotHasKey('receipt_path', $expensePayload);
        $this->assertTrue($expensePayload['has_receipt']);

        $signedUrl = URL::temporarySignedRoute('api.v1.media.signed', now()->addMinutes(5), ['key' => $receiptKey]);
        $streamRes = $this->get($signedUrl);
        $streamRes->assertOk();
        $streamRes->assertHeader('X-Content-Type-Options', 'nosniff');
        $this->assertStringContainsString('attachment', (string) $streamRes->headers->get('Content-Disposition'));
    }
}

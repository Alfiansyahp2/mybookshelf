<?php

namespace Tests\Feature;

use App\Contracts\Storage\MediaStorageInterface;
use App\Models\Book;
use App\Models\Budget;
use App\Models\Collection;
use App\Models\Expense;
use App\Models\ExpenseCategory;
use App\Models\ReadingSession;
use App\Models\Shelf;
use App\Models\User;
use App\Services\Accounting\CurrencyRateService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Symfony\Component\Process\Process;
use Tests\TestCase;

class SecPhase2HardeningTest extends TestCase
{
    use RefreshDatabase;

    public function test_sec11_security_headers_and_external_theme_script_are_enforced(): void
    {
        $response = $this->withServerVariables(['HTTPS' => 'on'])
            ->getJson('/api/health')
            ->assertOk();

        $response->assertHeader('X-Content-Type-Options', 'nosniff');
        $response->assertHeader('X-Frame-Options', 'DENY');
        $response->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
        $response->assertHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
        $response->assertHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
        $response->assertHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'; base-uri 'none'");

        $indexHtml = file_get_contents(base_path('frontend/index.html'));
        $this->assertIsString($indexHtml);
        $this->assertStringContainsString('<script src="/theme-init.js"></script>', $indexHtml);
        $this->assertDoesNotMatchRegularExpression('/<script(?![^>]*\bsrc=)[^>]*>/i', $indexHtml);
        $this->assertFileExists(base_path('frontend/public/theme-init.js'));

        $vercelRaw = file_get_contents(base_path('vercel.json'));
        $this->assertIsString($vercelRaw);
        $vercelConfig = json_decode($vercelRaw, true, 512, JSON_THROW_ON_ERROR);
        $headers = collect($vercelConfig['headers'][0]['headers'] ?? [])->keyBy('key');

        $csp = $headers->get('Content-Security-Policy')['value'] ?? '';
        $this->assertStringContainsString("script-src 'self'", $csp);
        $this->assertStringNotContainsString("script-src 'self' 'unsafe-inline'", $csp);
        $this->assertSame('DENY', $headers->get('X-Frame-Options')['value'] ?? null);
        $this->assertSame('nosniff', $headers->get('X-Content-Type-Options')['value'] ?? null);
    }

    public function test_sec14_cors_strict_allowlist_origin_trimming_and_session_encrypt_default(): void
    {
        $script = <<<'PHP'
require 'vendor/autoload.php';
$app = require 'bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
echo json_encode([
    'session_encrypt' => config('session.encrypt'),
    'cors' => config('cors'),
], JSON_THROW_ON_ERROR);
PHP;

        $process = new Process(
            [PHP_BINARY, '-r', $script],
            base_path(),
            [
                'APP_ENV' => 'production',
                'CORS_ALLOWED_ORIGINS' => 'https://app.example.test/, https://books.example.test///',
                'SESSION_ENCRYPT' => '',
            ]
        );
        $process->mustRun();

        $payload = json_decode($process->getOutput(), true, 512, JSON_THROW_ON_ERROR);

        $this->assertTrue($payload['session_encrypt']);
        $this->assertSame(['https://app.example.test', 'https://books.example.test'], $payload['cors']['allowed_origins']);
        $this->assertNotContains('*', $payload['cors']['allowed_methods']);
        $this->assertNotContains('*', $payload['cors']['allowed_headers']);
        $this->assertContains('X-XSRF-TOKEN', $payload['cors']['allowed_headers']);
        $this->assertContains('X-Request-Id', $payload['cors']['allowed_headers']);

        // Live CORS preflight honors allowed origin + X-Request-Id and rejects untrusted origin
        config(['cors.allowed_origins' => ['https://app.example.test']]);

        $allowedPreflight = $this->call('OPTIONS', '/api/v1/auth/login', [], [], [], [
            'HTTP_ORIGIN' => 'https://app.example.test',
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'POST',
            'HTTP_ACCESS_CONTROL_REQUEST_HEADERS' => 'Content-Type, X-XSRF-TOKEN, X-Request-Id',
        ]);
        $this->assertSame(204, $allowedPreflight->getStatusCode());
        $allowedPreflight->assertHeader('Access-Control-Allow-Origin', 'https://app.example.test');

        $deniedPreflight = $this->call('OPTIONS', '/api/v1/auth/login', [], [], [], [
            'HTTP_ORIGIN' => 'https://evil.example.test',
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'POST',
        ]);
        $this->assertNull($deniedPreflight->headers->get('Access-Control-Allow-Origin'));
    }

    public function test_sec14_signed_media_route_is_throttled(): void
    {
        /** @var MediaStorageInterface $storage */
        $storage = $this->app->make(MediaStorageInterface::class);
        $key = 'receipts/throttle-test.png';
        $storage->put($key, base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2Z0AAAAASUVORK5CYII='), 'image/png', 'private');

        $signedUrl = URL::temporarySignedRoute('api.v1.media.signed', now()->addMinutes(5), ['key' => $key]);
        $relativeSigned = (string) parse_url($signedUrl, PHP_URL_PATH).'?'.(string) parse_url($signedUrl, PHP_URL_QUERY);

        $throttleKey = md5('media127.0.0.1');
        RateLimiter::clear($throttleKey);

        $first = $this->get($relativeSigned)->assertOk();
        $first->assertHeader('X-RateLimit-Limit', '60');

        for ($i = 1; $i < 60; $i++) {
            $this->get($relativeSigned)->assertOk();
        }

        $this->get($relativeSigned)->assertStatus(429);
    }

    public function test_sec15_unseeded_foreign_currency_does_not_silently_fallback_one_to_one(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        // CHF has no DB rate and is not in conservative fallback table -> must reject with 422 instead of 1:1
        $this->postJson('/api/v1/accounting/expenses', [
            'title' => 'Swiss Book',
            'amount' => 50,
            'currency' => 'CHF',
            'expense_date' => now()->toDateString(),
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['currency']);

        // Book with CHF purchase price must also reject 422 cleanly without 1:1 fallback
        $this->postJson('/api/v1/books', [
            'title' => 'Swiss Priced Book',
            'author' => 'A. Author',
            'purchase_price' => 40,
            'purchase_currency' => 'CHF',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['currency']);

        // After configuring CHF -> IDR rate, expense converts cleanly using the configured multiplier
        app(CurrencyRateService::class)->setRate('CHF', 'IDR', 18000.0, [], $user->id);

        $this->postJson('/api/v1/accounting/expenses', [
            'title' => 'Swiss Book Configured',
            'amount' => 50,
            'currency' => 'CHF',
            'expense_date' => now()->toDateString(),
        ])
            ->assertStatus(201)
            ->assertJsonPath('data.amount_base_currency', '900000.00');
    }

    public function test_sec19_show_endpoints_bound_child_relations_and_hide_internal_fields(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $shelf = Shelf::create([
            'id' => (string) Str::uuid(),
            'user_id' => $user->id,
            'name' => 'Main Shelf',
            'capacity' => 25,
            'order' => 0,
            'span' => 6,
        ]);

        $collection = Collection::create([
            'id' => (string) Str::uuid(),
            'user_id' => $user->id,
            'name' => 'Favorites',
            'color' => '#8B5A2B',
            'icon' => 'bookmark',
        ]);

        $category = ExpenseCategory::create([
            'id' => (string) Str::uuid(),
            'user_id' => $user->id,
            'name' => 'Technical Books',
            'color' => '#3B82F6',
            'icon' => 'book',
        ]);

        Budget::create([
            'id' => (string) Str::uuid(),
            'user_id' => $user->id,
            'category_id' => $category->id,
            'name' => 'Tech Budget',
            'amount' => 1000000,
            'currency' => 'IDR',
            'amount_base_currency' => 1000000,
            'period' => 'monthly',
            'start_date' => now()->startOfMonth()->toDateString(),
            'end_date' => now()->endOfMonth()->toDateString(),
            'is_active' => true,
        ]);

        $firstBook = null;
        for ($i = 1; $i <= 12; $i++) {
            $book = Book::create([
                'id' => (string) Str::uuid(),
                'user_id' => $user->id,
                'shelf_id' => $shelf->id,
                'title' => "Bounded Book {$i}",
                'author' => 'Author Name',
                'position' => $i,
                'status' => 'unread',
            ]);
            $collection->books()->attach($book->id, ['order' => $i]);
            $firstBook ??= $book;

            Expense::create([
                'id' => (string) Str::uuid(),
                'user_id' => $user->id,
                'category_id' => $category->id,
                'title' => "Bounded Expense {$i}",
                'amount' => 10000,
                'currency' => 'IDR',
                'amount_base_currency' => 10000,
                'exchange_rate' => 1,
                'payment_method' => 'cash',
                'expense_date' => now(),
                'status' => 'completed',
            ]);
        }

        ReadingSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $user->id,
            'book_id' => $firstBook->id,
            'start_time' => now()->subMinutes(20),
            'end_time' => now(),
            'start_page' => 1,
            'end_page' => 15,
            'duration' => 1200,
        ]);

        $shelfRes = $this->getJson("/api/v1/shelves/{$shelf->id}?per_page=5")->assertOk();
        $this->assertCount(5, $shelfRes->json('data.books'));
        $this->assertSame(12, $shelfRes->json('data.occupancy.occupied'));
        $this->assertArrayNotHasKey('user_id', $shelfRes->json('data'));
        $this->assertArrayNotHasKey('user_id', $shelfRes->json('data.books.0'));
        $this->assertArrayNotHasKey('deleted_at', $shelfRes->json('data.books.0'));

        $collectionRes = $this->getJson("/api/v1/collections/{$collection->id}?per_page=4")->assertOk();
        $this->assertCount(4, $collectionRes->json('data.books'));
        $this->assertArrayNotHasKey('user_id', $collectionRes->json('data'));
        $this->assertArrayNotHasKey('deleted_at', $collectionRes->json('data'));

        $categoryRes = $this->getJson("/api/v1/accounting/categories/{$category->id}?per_page=6")->assertOk();
        $this->assertCount(6, $categoryRes->json('data.expenses'));
        $this->assertArrayNotHasKey('user_id', $categoryRes->json('data'));
        $this->assertArrayNotHasKey('deleted_at', $categoryRes->json('data'));
        $this->assertArrayNotHasKey('user_id', $categoryRes->json('data.expenses.0'));
        $this->assertArrayNotHasKey('deleted_at', $categoryRes->json('data.expenses.0'));
        $this->assertArrayNotHasKey('user_id', $categoryRes->json('data.budgets.0'));
        $this->assertArrayNotHasKey('deleted_at', $categoryRes->json('data.budgets.0'));

        $sessionsRes = $this->getJson('/api/v1/reading-sessions')->assertOk();
        $this->assertArrayNotHasKey('user_id', $sessionsRes->json('data.0'));
    }
}

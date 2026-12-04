<?php

namespace Tests\Feature;

use App\Contracts\Storage\MediaStorageInterface;
use App\Jobs\ExportAccountingReportJob;
use App\Models\Book;
use App\Models\Budget;
use App\Models\Expense;
use App\Models\ExpenseCategory;
use App\Models\User;
use App\Services\Accounting\AccountingReportService;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Http\Middleware\ValidateCsrfToken;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Symfony\Component\Process\Process;
use Tests\TestCase;

class SecPhase1CommunicationSecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_sec01_sanctum_stateful_domains_falls_back_to_frontend_url_host(): void
    {
        $script = <<<'PHP'
require 'vendor/autoload.php';
$app = require 'bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
echo json_encode(config('sanctum.stateful'), JSON_THROW_ON_ERROR);
PHP;

        $process = new Process(
            [PHP_BINARY, '-r', $script],
            base_path(),
            [
                'APP_ENV' => 'production',
                'FRONTEND_URL' => 'https://books.example.test:8443/app',
                'SANCTUM_STATEFUL_DOMAINS' => '',
                'APP_URL' => 'https://api.example.test',
            ]
        );
        $process->mustRun();

        $stateful = json_decode($process->getOutput(), true, 512, JSON_THROW_ON_ERROR);

        $this->assertIsArray($stateful);
        $this->assertContains('books.example.test:8443', $stateful);
        $this->assertContains('api.example.test', $stateful);
        $this->assertNotContains('localhost', $stateful);
        $this->assertNotContains('', $stateful);
    }

    public function test_sec05_stateful_auth_login_and_register_require_csrf_token(): void
    {
        $csrfMiddleware = $this->app->make(ValidateCsrfToken::class);
        $this->assertNotContains('api/v1/auth/login', $csrfMiddleware->getExcludedPaths());
        $this->assertNotContains('api/v1/auth/register', $csrfMiddleware->getExcludedPaths());

        config([
            'sanctum.stateful' => array_unique(array_merge(
                config('sanctum.stateful', []),
                ['localhost:5173']
            )),
        ]);

        // Override only runningUnitTests() so CSRF enforcement mirrors HTTP runtime without changing global env.
        $strictCsrf = new class($this->app, $this->app->make('encrypter')) extends ValidateCsrfToken
        {
            protected function runningUnitTests(): bool
            {
                return false;
            }
        };

        $this->app->instance(ValidateCsrfToken::class, $strictCsrf);
        config(['sanctum.middleware.validate_csrf_token' => ValidateCsrfToken::class]);

        $user = User::factory()->create([
            'password' => Hash::make('StrongPass123'),
        ]);

        $headers = [
            'Origin' => 'http://localhost:5173',
            'Referer' => 'http://localhost:5173/login',
        ];

        $this->withHeaders($headers)
            ->postJson('/api/v1/auth/login', [
                'email' => $user->email,
                'password' => 'StrongPass123',
            ])
            ->assertStatus(419);

        $this->withHeaders($headers)
            ->postJson('/api/v1/auth/register', [
                'name' => 'CSRF Blocked',
                'email' => 'csrf-blocked@example.com',
                'password' => 'StrongPass123',
                'password_confirmation' => 'StrongPass123',
            ])
            ->assertStatus(419);

        $this->withHeaders($headers)
            ->postJson('/api/v1/auth/forgot-password', [
                'email' => $user->email,
            ])
            ->assertStatus(419);

        $this->withHeaders($headers)
            ->postJson('/api/v1/auth/reset-password', [
                'token' => 'fake-token',
                'email' => $user->email,
                'password' => 'NewStrong123',
                'password_confirmation' => 'NewStrong123',
            ])
            ->assertStatus(419);
    }

    public function test_sec06_trusted_proxies_honor_forwarded_ip_and_https_only_when_configured(): void
    {
        config(['trustedproxy.proxies' => '*']);

        $this->withServerVariables([
            'REMOTE_ADDR' => '10.10.0.1',
            'HTTP_X_FORWARDED_FOR' => '203.0.113.42',
            'HTTP_X_FORWARDED_PROTO' => 'https',
            'HTTP_X_FORWARDED_HOST' => 'api.books.example.test',
            'HTTP_X_FORWARDED_PORT' => '443',
        ])->getJson('/api/health')->assertOk();

        $this->assertSame('203.0.113.42', request()->ip());
        $this->assertTrue(request()->isSecure());

        $signedUrl = URL::temporarySignedRoute(
            'api.v1.media.signed',
            now()->addMinutes(5),
            ['path' => 'covers/test.jpg']
        );
        $this->assertStringStartsWith('https://api.books.example.test/', $signedUrl);

        // Reset proxy trust and verify spoofed forwarded IP is ignored
        config(['trustedproxy.proxies' => null]);

        $this->withServerVariables([
            'REMOTE_ADDR' => '198.51.100.10',
            'HTTP_X_FORWARDED_FOR' => '203.0.113.99',
        ])->getJson('/api/health')->assertOk();

        $this->assertSame('198.51.100.10', request()->ip());
    }

    public function test_sec07_strict_query_validation_and_uuid_bail_across_modules(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $budget = Budget::create([
            'id' => (string) Str::uuid(),
            'user_id' => $user->id,
            'name' => 'Monthly Books',
            'amount' => 500000,
            'currency' => 'IDR',
            'amount_base_currency' => 500000,
            'period' => 'monthly',
            'start_date' => now()->startOfMonth()->toDateString(),
            'end_date' => now()->endOfMonth()->toDateString(),
            'is_active' => true,
        ]);

        // Accounting expenses query validation
        $this->getJson('/api/v1/accounting/expenses?sort_by=dropped_column')
            ->assertStatus(422)
            ->assertJsonValidationErrors(['sort_by']);

        $this->getJson('/api/v1/accounting/expenses?per_page=500')
            ->assertStatus(422)
            ->assertJsonValidationErrors(['per_page']);

        $this->getJson('/api/v1/accounting/expenses?category_id=not-a-uuid')
            ->assertStatus(422)
            ->assertJsonValidationErrors(['category_id']);

        $this->getJson('/api/v1/accounting/expenses?is_recurring=true')
            ->assertOk();

        // Accounting budgets & categories query validation
        $this->getJson('/api/v1/accounting/budgets?sort_by=amount;DROP')
            ->assertStatus(422)
            ->assertJsonValidationErrors(['sort_by']);

        $this->getJson('/api/v1/accounting/budgets?is_active=false')
            ->assertOk();

        $this->getJson("/api/v1/accounting/budgets/{$budget->id}/expenses?per_page=101")
            ->assertStatus(422)
            ->assertJsonValidationErrors(['per_page']);

        $this->getJson('/api/v1/accounting/categories?per_page=101')
            ->assertStatus(422)
            ->assertJsonValidationErrors(['per_page']);

        // Library shelf_id UUID validation + strict per_page max 100
        $this->getJson('/api/v1/books?shelf_id=invalid-uuid')
            ->assertStatus(422)
            ->assertJsonValidationErrors(['shelf_id']);

        $this->getJson('/api/v1/books?per_page=500')
            ->assertStatus(422)
            ->assertJsonValidationErrors(['per_page']);

        $this->getJson('/api/v1/books?per_page=100')
            ->assertOk();

        // Reading sessions query validation
        $this->getJson('/api/v1/reading-sessions?sort_by=bad_col')
            ->assertStatus(422)
            ->assertJsonValidationErrors(['sort_by']);

        $this->getJson('/api/v1/reading-sessions?per_page=200')
            ->assertStatus(422)
            ->assertJsonValidationErrors(['per_page']);

        $this->getJson('/api/v1/reading-sessions?book_id=not-a-uuid')
            ->assertStatus(422)
            ->assertJsonValidationErrors(['book_id']);

        // Bail at uuid before DB exists query on malformed owned UUID
        $this->postJson('/api/v1/accounting/expenses', [
            'title' => 'Book Purchase',
            'amount' => 100000,
            'currency' => 'IDR',
            'category_id' => 'not-a-uuid',
            'expense_date' => now()->toDateString(),
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['category_id']);
    }

    public function test_sec08_csv_formula_neutralization_unique_filenames_and_job_rethrow(): void
    {
        $user = User::factory()->create();

        $dangerousCategories = [
            '=cmd|"/C calc"!A0',
            '+SUM(1,2)',
            '-2+3',
            '@HYPERLINK("http://evil.test")',
            " \t=1+1",
        ];

        foreach ($dangerousCategories as $name) {
            $category = ExpenseCategory::create([
                'id' => (string) Str::uuid(),
                'user_id' => $user->id,
                'name' => $name,
                'color' => '#8B5A2B',
                'icon' => 'book',
            ]);

            Expense::create([
                'id' => (string) Str::uuid(),
                'user_id' => $user->id,
                'category_id' => $category->id,
                'title' => 'Book Purchase',
                'amount' => 50000,
                'currency' => 'IDR',
                'amount_base_currency' => 50000,
                'exchange_rate' => 1,
                'payment_method' => 'transfer',
                'expense_date' => now(),
                'status' => 'completed',
            ]);
        }

        /** @var AccountingReportService $reportService */
        $reportService = $this->app->make(AccountingReportService::class);

        $firstArtifact = $reportService->buildExportArtifact(
            $user->id,
            ['report_type' => 'expenses', 'format' => 'csv'],
            '11111111-1111-1111-1111-111111111111'
        );
        $secondArtifact = $reportService->buildExportArtifact(
            $user->id,
            ['report_type' => 'expenses', 'format' => 'csv'],
            '22222222-2222-2222-2222-222222222222'
        );
        $fallbackArtifact = $reportService->buildExportArtifact(
            $user->id,
            ['report_type' => 'expenses', 'format' => 'csv']
        );

        $this->assertNotSame($firstArtifact['filename'], $secondArtifact['filename']);
        $this->assertNotSame($firstArtifact['filename'], $fallbackArtifact['filename']);
        $this->assertStringContainsString("'=cmd|", $firstArtifact['content']);
        $this->assertStringContainsString("'+SUM(1,2)", $firstArtifact['content']);
        $this->assertStringContainsString("'-2+3", $firstArtifact['content']);
        $this->assertStringContainsString("'@HYPERLINK", $firstArtifact['content']);
        $this->assertStringContainsString("' \t=1+1", $firstArtifact['content']);

        // Job failure must update cache status and rethrow so retry/failed_jobs runs
        $failingStorage = $this->createMock(MediaStorageInterface::class);
        $failingStorage->method('put')->willThrowException(new \RuntimeException('Storage unavailable'));

        $exportId = (string) Str::uuid();
        $job = new ExportAccountingReportJob($user->id, $exportId, [
            'report_type' => 'expenses',
            'format' => 'csv',
        ]);

        $thrown = false;
        try {
            $job->handle($reportService, $failingStorage);
        } catch (\RuntimeException $e) {
            $thrown = true;
            $this->assertSame('Storage unavailable', $e->getMessage());
        }

        $this->assertTrue($thrown, 'ExportAccountingReportJob must rethrow after recording failure status.');
        $cachedStatus = Cache::get(ExportAccountingReportJob::cacheKey($user->id, $exportId));
        $this->assertSame('failed', $cachedStatus['status'] ?? null);
    }

    public function test_sec09_password_policy_and_email_or_password_change_security_effects(): void
    {
        Notification::fake();

        // Password::defaults() rejects numeric-only or letter-only passwords on register
        $this->postJson('/api/v1/auth/register', [
            'name' => 'Weak Pass',
            'email' => 'weak@example.com',
            'password' => '12345678',
            'password_confirmation' => '12345678',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['password']);

        $user = User::factory()->create([
            'email_verified_at' => now(),
            'password' => Hash::make('OldStrong123'),
            'remember_token' => 'initial-remember-token',
        ]);

        $user->createToken('api-token');
        $this->assertSame(1, $user->tokens()->count());

        Sanctum::actingAs($user);

        // Changing name only keeps email verified
        $this->putJson('/api/v1/user/profile', [
            'name' => 'Updated Reader',
            'email' => $user->email,
        ])->assertOk();

        $this->assertNotNull($user->fresh()->email_verified_at);
        Notification::assertNothingSent();

        // Changing email resets verification and dispatches verification notification
        $this->putJson('/api/v1/user/profile', [
            'name' => 'Updated Reader',
            'email' => 'changed-email@example.com',
        ])->assertOk();

        $this->assertNull($user->fresh()->email_verified_at);
        Notification::assertSentTo($user, VerifyEmail::class);

        // Weak new password rejected by Password::defaults()
        $this->putJson('/api/v1/user/password', [
            'current_password' => 'OldStrong123',
            'password' => 'onlyletters',
            'password_confirmation' => 'onlyletters',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['password']);

        // Insert another active DB session row if sessions table exists
        if (DB::getSchemaBuilder()->hasTable(config('session.table', 'sessions'))) {
            config(['session.driver' => 'database']);
            DB::table(config('session.table', 'sessions'))->insert([
                'id' => 'other-session-'.Str::random(10),
                'user_id' => $user->id,
                'ip_address' => '127.0.0.1',
                'user_agent' => 'PHPUnit',
                'payload' => base64_encode(serialize([])),
                'last_activity' => time(),
            ]);
        }

        // Valid password change rotates remember_token, revokes personal_access_tokens, clears DB sessions
        $this->putJson('/api/v1/user/password', [
            'current_password' => 'OldStrong123',
            'password' => 'NewStrong123',
            'password_confirmation' => 'NewStrong123',
        ])->assertOk();

        $freshUser = $user->fresh();
        $this->assertTrue(Hash::check('NewStrong123', $freshUser->password));
        $this->assertNotSame('initial-remember-token', $freshUser->remember_token);
        $this->assertSame(0, $freshUser->tokens()->count());

        if (DB::getSchemaBuilder()->hasTable(config('session.table', 'sessions'))) {
            $remainingSessions = DB::table(config('session.table', 'sessions'))
                ->where('user_id', $user->id)
                ->count();
            $this->assertSame(0, $remainingSessions);
        }
    }

    public function test_analytics_purchase_history_form_requests_and_wishlist_summary_behave_safely(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->getJson('/api/v1/statistics?year=1800')
            ->assertStatus(422)
            ->assertJsonValidationErrors(['year']);

        $this->getJson('/api/v1/achievements?category=invalid')
            ->assertStatus(422)
            ->assertJsonValidationErrors(['category']);

        $this->getJson('/api/v1/books/purchase-history?months=120')
            ->assertStatus(422)
            ->assertJsonValidationErrors(['months']);

        $this->getJson('/api/v1/statistics?year=2026')->assertOk();
        $this->getJson('/api/v1/achievements?unlocked=false')->assertOk();
        $this->getJson('/api/v1/books/purchase-history?months=6')->assertOk();

        Book::create([
            'id' => Str::uuid()->toString(),
            'user_id' => $user->id,
            'title' => 'Wishlist 1',
            'author' => 'Martin Fowler',
            'genre' => 'Architecture, Engineering',
            'pages' => 400,
            'status' => 'wishlist',
        ]);
        Book::create([
            'id' => Str::uuid()->toString(),
            'user_id' => $user->id,
            'title' => 'Wishlist 2',
            'author' => 'Martin Fowler',
            'genre' => 'Engineering',
            'pages' => 300,
            'status' => 'wishlist',
        ]);
        Book::create([
            'id' => Str::uuid()->toString(),
            'user_id' => $user->id,
            'title' => 'Non Wishlist',
            'author' => 'Someone Else',
            'genre' => 'Fiction',
            'pages' => 200,
            'status' => 'unread',
        ]);

        $this->getJson('/api/v1/books/wishlist-summary')
            ->assertOk()
            ->assertJsonPath('data.total', 2)
            ->assertJsonPath('data.top_genre', 'Engineering')
            ->assertJsonPath('data.top_author', 'Martin Fowler');

        $this->artisan('accounting:sync-books')->assertSuccessful();
    }

    public function test_sec09_forgot_and_reset_password_flow_enforces_policy_and_revokes_sessions(): void
    {
        Notification::fake();

        $user = User::factory()->create([
            'password' => Hash::make('OldStrong123'),
            'remember_token' => 'initial-reset-remember-token',
        ]);
        $user->createToken('existing-token');

        if (DB::getSchemaBuilder()->hasTable(config('session.table', 'sessions'))) {
            config(['session.driver' => 'database']);
            DB::table(config('session.table', 'sessions'))->insert([
                'id' => 'reset-session-'.Str::random(10),
                'user_id' => $user->id,
                'ip_address' => '127.0.0.1',
                'user_agent' => 'PHPUnit',
                'payload' => base64_encode(serialize([])),
                'last_activity' => time(),
            ]);
        }

        // Unknown email still returns generic 200 without user enumeration
        $this->postJson('/api/v1/auth/forgot-password', [
            'email' => 'unknown-reader@example.com',
        ])->assertOk();
        Notification::assertNothingSent();

        // Known email sends ResetPassword notification targeting SPA /reset-password route
        $this->postJson('/api/v1/auth/forgot-password', [
            'email' => $user->email,
        ])->assertOk();

        $capturedToken = null;
        Notification::assertSentTo($user, ResetPassword::class, function (ResetPassword $notification) use ($user, &$capturedToken): bool {
            $capturedToken = $notification->token;
            $resetUrl = $notification->toMail($user)->actionUrl;

            return str_contains($resetUrl, '/reset-password?')
                && str_contains($resetUrl, 'token='.urlencode($notification->token))
                && str_contains($resetUrl, 'email='.urlencode($user->email));
        });

        $this->assertNotNull($capturedToken);

        // Weak password rejected by Password::defaults()
        $this->postJson('/api/v1/auth/reset-password', [
            'token' => $capturedToken,
            'email' => $user->email,
            'password' => '12345678',
            'password_confirmation' => '12345678',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['password']);

        // Valid reset updates password, rotates remember_token, revokes tokens & DB sessions
        $this->postJson('/api/v1/auth/reset-password', [
            'token' => $capturedToken,
            'email' => $user->email,
            'password' => 'ResetStrong123',
            'password_confirmation' => 'ResetStrong123',
        ])->assertOk();

        $freshUser = $user->fresh();
        $this->assertTrue(Hash::check('ResetStrong123', $freshUser->password));
        $this->assertNotSame('initial-reset-remember-token', $freshUser->remember_token);
        $this->assertSame(0, $freshUser->tokens()->count());

        if (DB::getSchemaBuilder()->hasTable(config('session.table', 'sessions'))) {
            $remainingSessions = DB::table(config('session.table', 'sessions'))
                ->where('user_id', $user->id)
                ->count();
            $this->assertSame(0, $remainingSessions);
        }

        // Consumed token cannot be reused
        $this->postJson('/api/v1/auth/reset-password', [
            'token' => $capturedToken,
            'email' => $user->email,
            'password' => 'AnotherStrong123',
            'password_confirmation' => 'AnotherStrong123',
        ])->assertStatus(422);
    }
}

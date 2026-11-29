<?php

namespace Tests\Feature;

use App\Contracts\Storage\MediaStorageInterface;
use App\Jobs\ExportAccountingReportJob;
use App\Models\Book;
use App\Models\CurrencyRate;
use App\Models\Expense;
use App\Models\Shelf;
use App\Models\User;
use App\Services\Accounting\CurrencyRateService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SecPhase0SecurityAndBootTest extends TestCase
{
    use RefreshDatabase;

    public function test_production_provider_manifest_does_not_register_ide_helper(): void
    {
        $providers = require base_path('bootstrap/providers.php');

        $this->assertIsArray($providers);
        $this->assertNotContains('Barryvdh\\LaravelIdeHelper\\IdeHelperServiceProvider', $providers);
    }

    public function test_regular_user_cannot_sync_global_rates_and_custom_rates_are_isolated_per_user(): void
    {
        $service = app(CurrencyRateService::class);
        $timestamp = now()->startOfDay()->addHours(10);

        // System/CLI global rate (user_id = null)
        $globalRate = $service->setRate('USD', 'IDR', 15500.0, [
            'effective_date' => $timestamp,
            'force' => true,
        ]);

        $userA = User::factory()->create();
        $userB = User::factory()->create();

        // Sync endpoint must reject non-admin users with 403 Forbidden
        Sanctum::actingAs($userA);
        $this->postJson('/api/v1/accounting/currency/rates/sync')
            ->assertStatus(403);

        // User A sets a personal USD -> IDR override at the exact same timestamp as global rate
        $resA = $this->postJson('/api/v1/accounting/currency/rates', [
            'from_currency' => 'USD',
            'to_currency' => 'IDR',
            'rate' => 16200.5,
            'effective_date' => $timestamp->toIso8601String(),
        ]);
        $resA->assertStatus(201)
            ->assertJsonPath('data.is_custom', true);

        // Global rate remains completely untouched
        $this->assertEqualsWithDelta(15500.0, (float) $globalRate->fresh()->rate, 0.001);
        $this->assertNull($globalRate->fresh()->user_id);

        // User B sets their own rate at the exact same effective_date without unique collision
        Sanctum::actingAs($userB);
        $this->postJson('/api/v1/accounting/currency/rates', [
            'from_currency' => 'USD',
            'to_currency' => 'IDR',
            'rate' => 15900.0,
            'effective_date' => $timestamp->toIso8601String(),
        ])->assertStatus(201)
            ->assertJsonPath('data.is_custom', true);

        // Conversion honors each user's custom rate independently
        $convB = $this->postJson('/api/v1/accounting/currency/convert', [
            'amount' => 10,
            'from_currency' => 'USD',
            'to_currency' => 'IDR',
        ]);
        $convB->assertStatus(200)
            ->assertJsonPath('data.converted_amount', 159000);

        Sanctum::actingAs($userA);
        $convA = $this->postJson('/api/v1/accounting/currency/convert', [
            'amount' => 10,
            'from_currency' => 'USD',
            'to_currency' => 'IDR',
        ]);
        $convA->assertStatus(200)
            ->assertJsonPath('data.converted_amount', 162005);

        // User C with no custom rate falls back cleanly to the global rate
        $userC = User::factory()->create();
        Sanctum::actingAs($userC);
        $this->postJson('/api/v1/accounting/currency/convert', [
            'amount' => 10,
            'from_currency' => 'USD',
            'to_currency' => 'IDR',
        ])->assertStatus(200)
            ->assertJsonPath('data.converted_amount', 155000);

        // Old rate deactivation by User A only touches User A's old rows, never global or User B's rows
        $oldGlobal = CurrencyRate::create([
            'id' => Str::uuid()->toString(),
            'user_id' => null,
            'from_currency' => 'EUR',
            'to_currency' => 'IDR',
            'rate' => 17000,
            'effective_date' => now()->subDays(45),
            'is_active' => true,
        ]);
        $oldUserA = CurrencyRate::create([
            'id' => Str::uuid()->toString(),
            'user_id' => $userA->id,
            'from_currency' => 'EUR',
            'to_currency' => 'IDR',
            'rate' => 17500,
            'effective_date' => now()->subDays(45),
            'is_active' => true,
        ]);
        $oldUserB = CurrencyRate::create([
            'id' => Str::uuid()->toString(),
            'user_id' => $userB->id,
            'from_currency' => 'EUR',
            'to_currency' => 'IDR',
            'rate' => 17200,
            'effective_date' => now()->subDays(45),
            'is_active' => true,
        ]);

        Sanctum::actingAs($userA);
        $this->postJson('/api/v1/accounting/currency/rates/deactivate-old', ['days_to_keep' => 30])
            ->assertStatus(200)
            ->assertJsonPath('data.deactivated_count', 1);

        $this->assertFalse($oldUserA->fresh()->is_active);
        $this->assertTrue($oldGlobal->fresh()->is_active);
        $this->assertTrue($oldUserB->fresh()->is_active);
    }

    public function test_receipt_upload_blocks_mime_hint_bypass_and_sanitizes_filename(): void
    {
        Storage::fake('local');
        Storage::fake('public');
        Config::set('filesystems.media_disk', 'public');
        Config::set('filesystems.private_media_disk', null);

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $expense = Expense::create([
            'id' => Str::uuid()->toString(),
            'user_id' => $user->id,
            'title' => 'Receipt Security Check',
            'amount' => 120000,
            'currency' => 'IDR',
            'amount_base_currency' => 120000,
            'exchange_rate' => 1,
            'payment_method' => 'cash',
            'expense_date' => now(),
            'status' => 'completed',
        ]);

        // HTML payload disguised with application/pdf data URI hint must be rejected
        $htmlPayload = base64_encode('<html><body><script>alert(1)</script></body></html>');
        $this->postJson("/api/v1/accounting/expenses/{$expense->id}/receipt", [
            'data' => "data:application/pdf;base64,{$htmlPayload}",
            'mime_type' => 'application/pdf',
            'filename' => 'spoofed.pdf',
        ])->assertStatus(422);

        // SVG payload disguised with image/png mime_type hint must be rejected
        $svgPayload = base64_encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
        $this->postJson("/api/v1/accounting/expenses/{$expense->id}/receipt", [
            'data' => $svgPayload,
            'mime_type' => 'image/png',
            'filename' => 'spoofed.png',
        ])->assertStatus(422);

        // Valid PDF with traversal filename is accepted, sanitized, and stored ONLY on private local disk
        $minimalPdf = "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n";
        $pdfRes = $this->postJson("/api/v1/accounting/expenses/{$expense->id}/receipt", [
            'data' => base64_encode($minimalPdf),
            'filename' => "../../invoice\x00.pdf",
        ]);

        $pdfRes->assertStatus(200)
            ->assertJsonPath('data.has_receipt', true)
            ->assertJsonPath('data.receipt_mime_type', 'application/pdf')
            ->assertJsonPath('data.receipt_filename', 'invoice.pdf');
        $this->assertArrayNotHasKey('receipt_path', $pdfRes->json('data'));

        $storedKey = (string) $expense->fresh()->receipt_path;
        Storage::disk('local')->assertExists($storedKey);
        Storage::disk('public')->assertMissing($storedKey);
    }

    public function test_signed_media_isolates_private_disk_and_sets_nosniff_and_attachment_headers(): void
    {
        Storage::fake('local');
        Storage::fake('public');
        Config::set('filesystems.media_disk', 'public');
        Config::set('filesystems.private_media_disk', null);

        $user = User::factory()->create();
        $shelf = Shelf::create([
            'user_id' => $user->id,
            'name' => 'Public Cover Shelf',
            'capacity' => 10,
            'order' => 0,
            'span' => 12,
        ]);
        $book = Book::create([
            'user_id' => $user->id,
            'shelf_id' => $shelf->id,
            'title' => 'Public Cover Book',
            'author' => 'Tester',
            'pages' => 100,
        ]);

        Sanctum::actingAs($user);

        // Book covers still go to public media disk
        $coverRes = $this->postJson("/api/v1/books/{$book->id}/cover", [
            'cover' => UploadedFile::fake()->image('cover.png', 200, 300),
        ]);
        $coverRes->assertStatus(200);
        $coverKey = (string) $coverRes->json('data.cover_key');
        Storage::disk('public')->assertExists($coverKey);
        Storage::disk('local')->assertMissing($coverKey);

        // Export artifacts go to private local disk and status JSON never leaks storage_key
        $exportId = Str::uuid()->toString();
        $this->app->call([new ExportAccountingReportJob($user->id, $exportId, [
            'report_type' => 'overview',
            'format' => 'csv',
        ]), 'handle']);

        $statusRes = $this->getJson("/api/v1/accounting/reports/exports/{$exportId}");
        $statusRes->assertStatus(200);
        $this->assertArrayNotHasKey('storage_key', $statusRes->json('data'));

        $exportFilename = (string) $statusRes->json('data.filename');
        $exportKey = "exports/{$user->id}/{$exportFilename}";
        Storage::disk('local')->assertExists($exportKey);
        Storage::disk('public')->assertMissing($exportKey);

        // Non-image export via SignedMediaController includes nosniff and attachment headers
        $signedExportUrl = app(MediaStorageInterface::class)->temporarySignedUrl($exportKey, 5);
        $downloadRes = $this->get($signedExportUrl);
        $downloadRes->assertStatus(200)
            ->assertHeader('X-Content-Type-Options', 'nosniff');
        $this->assertStringContainsString(
            'attachment',
            strtolower((string) $downloadRes->headers->get('Content-Disposition'))
        );

        // Image receipt via SignedMediaController includes nosniff without forcing attachment
        $imageKey = "receipts/{$user->id}/receipt_test.png";
        $fakeImage = UploadedFile::fake()->image('r.png', 20, 20);
        app(MediaStorageInterface::class)->put($imageKey, $fakeImage->getContent(), 'image/png', 'private');

        $signedImageUrl = URL::temporarySignedRoute('api.v1.media.signed', now()->addMinutes(5), ['key' => $imageKey]);
        $imageRes = $this->get($signedImageUrl);
        $imageRes->assertStatus(200)
            ->assertHeader('X-Content-Type-Options', 'nosniff');
        $this->assertStringNotContainsString(
            'attachment',
            strtolower((string) $imageRes->headers->get('Content-Disposition'))
        );
    }
}

<?php

namespace Tests\Unit\Services;

use App\Events\BookFinished;
use App\Models\Book;
use App\Models\ReadingSession;
use App\Models\TimelineEvent;
use App\Models\User;
use App\Services\Library\BookService;
use App\Services\Reading\ReadingProgressSynchronizer;
use App\Services\Reading\ReadingSessionService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Str;
use ReflectionClass;
use Tests\TestCase;

class ReadingProgressSynchronizerTest extends TestCase
{
    use RefreshDatabase;

    public function test_book_and_reading_session_services_resolve_acyclically_from_container(): void
    {
        $syncReflection = new ReflectionClass(ReadingProgressSynchronizer::class);
        $syncConstructor = $syncReflection->getConstructor();
        $this->assertNull($syncConstructor);

        $sessionReflection = new ReflectionClass(ReadingSessionService::class);
        $sessionParams = array_map(
            static fn ($param): string => (string) $param->getType(),
            $sessionReflection->getConstructor()?->getParameters() ?? []
        );

        $this->assertNotContains(BookService::class, $sessionParams);
        $this->assertContains(ReadingProgressSynchronizer::class, $sessionParams);

        $syncA = app(ReadingProgressSynchronizer::class);
        $sessionService = app(ReadingSessionService::class);
        $bookService = app(BookService::class);

        $this->assertInstanceOf(ReadingProgressSynchronizer::class, $syncA);
        $this->assertInstanceOf(ReadingSessionService::class, $sessionService);
        $this->assertInstanceOf(BookService::class, $bookService);
    }

    public function test_reading_session_model_exposes_pause_fillable_attributes_and_casts(): void
    {
        $session = new ReadingSession;

        $this->assertContains('is_paused', $session->getFillable());
        $this->assertContains('paused_seconds', $session->getFillable());
        $this->assertContains('last_paused_at', $session->getFillable());

        $casts = $session->getCasts();
        $this->assertSame('boolean', $casts['is_paused'] ?? null);
        $this->assertSame('integer', $casts['paused_seconds'] ?? null);
        $this->assertSame('datetime', $casts['last_paused_at'] ?? null);
    }

    public function test_append_read_date_deduplicates_and_sorts_descending(): void
    {
        $synchronizer = app(ReadingProgressSynchronizer::class);

        $dates = $synchronizer->appendReadDate(
            ['2026-11-10', '2026-11-28', '2026-11-10'],
            Carbon::parse('2026-11-20')
        );

        $this->assertSame(['2026-11-28', '2026-11-20', '2026-11-10'], $dates);
    }

    public function test_sync_from_sessions_completes_book_and_writes_standardized_timeline(): void
    {
        Event::fake([BookFinished::class]);

        $user = User::factory()->create();
        $book = Book::create([
            'id' => Str::uuid()->toString(),
            'user_id' => $user->id,
            'title' => 'Clean Code',
            'author' => 'Robert C. Martin',
            'pages' => 100,
            'status' => 'reading',
            'current_page' => 20,
        ]);

        ReadingSession::create([
            'id' => Str::uuid()->toString(),
            'user_id' => $user->id,
            'book_id' => $book->id,
            'start_time' => now()->subMinutes(40),
            'end_time' => now()->subMinutes(5),
            'start_page' => 20,
            'end_page' => 100,
            'duration' => 2100,
        ]);

        $synced = app(ReadingSessionService::class)->syncBookProgress($book, $user->id);

        $this->assertSame('finished', $synced->status);
        $this->assertSame(100, $synced->current_page);
        $this->assertEquals(100.0, (float) $synced->progress);

        $timeline = TimelineEvent::where('book_id', $book->id)->where('type', 'finished')->first();
        $this->assertNotNull($timeline);
        $this->assertSame('Finished reading', $timeline->description);
        $this->assertSame(100, $timeline->metadata['page'] ?? null);

        Event::assertDispatched(BookFinished::class, fn (BookFinished $event): bool => $event->book->id === $book->id);
    }
}

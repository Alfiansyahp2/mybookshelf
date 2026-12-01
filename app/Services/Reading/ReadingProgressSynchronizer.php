<?php

namespace App\Services\Reading;

use App\Events\BookFinished;
use App\Models\Book;
use App\Models\ReadingSession;
use App\Models\TimelineEvent;
use Carbon\Carbon;
use Illuminate\Support\Str;

class ReadingProgressSynchronizer
{
    /**
     * Append a unique read date in descending chronological order.
     *
     * @param  array<int, string>  $readDates
     * @return list<string>
     */
    public function appendReadDate(array $readDates, ?Carbon $date = null): array
    {
        $day = ($date ?? now())->format('Y-m-d');

        if (! in_array($day, $readDates, true)) {
            $readDates[] = $day;
        }

        $unique = array_values(array_unique($readDates));
        usort($unique, static fn (string $a, string $b): int => (int) strtotime($b) <=> (int) strtotime($a));

        return $unique;
    }

    /**
     * Create a standardized timeline event for a book.
     *
     * @param  array<string, mixed>  $extraMetadata
     */
    public function recordTimelineEvent(
        Book $book,
        string $type,
        string $description,
        array $extraMetadata = []
    ): TimelineEvent {
        return TimelineEvent::create([
            'id' => Str::uuid()->toString(),
            'book_id' => $book->id,
            'type' => $type,
            'date' => now(),
            'description' => $description,
            'metadata' => array_merge([
                'page' => $book->current_page,
                'progress' => $book->progress,
            ], $extraMetadata),
        ]);
    }

    /**
     * Get the latest ended session page for a book.
     */
    public function getLatestEndPage(Book $book, string $userId): int
    {
        $latestSession = ReadingSession::where('user_id', $userId)
            ->where('book_id', $book->id)
            ->whereNotNull('end_page')
            ->orderBy('end_time', 'desc')
            ->first();

        return $latestSession !== null ? (int) $latestSession->end_page : 0;
    }

    /**
     * Calculate progress percentage from the furthest completed session page.
     */
    public function calculateProgressFromSessions(Book $book, string $userId): float
    {
        if ($book->pages <= 0) {
            return 0.0;
        }

        $highestPage = (int) (ReadingSession::where('user_id', $userId)
            ->where('book_id', $book->id)
            ->whereNotNull('end_page')
            ->max('end_page') ?? 0);

        return min(100.0, round(($highestPage / $book->pages) * 100, 2));
    }

    /**
     * Synchronize a book's reading progress from its completed reading sessions and dispatch finish events once.
     */
    public function syncFromSessions(Book $book, string $userId): Book
    {
        $currentPage = $this->getLatestEndPage($book, $userId);
        $progress = $this->calculateProgressFromSessions($book, $userId);

        $updateData = [
            'current_page' => $currentPage,
            'progress' => $progress,
            'last_modified' => now(),
        ];

        $autoFinished = $progress >= 100 && $book->status !== 'finished';
        if ($autoFinished) {
            $updateData['status'] = 'finished';
            $updateData['finished_date'] = now();
            $updateData['read_dates'] = $this->appendReadDate($book->read_dates ?? []);
        }

        $book->update($updateData);

        if ($autoFinished) {
            $this->recordTimelineEvent($book, 'finished', 'Finished reading', [
                'page' => $currentPage,
                'progress' => $progress,
            ]);
        }

        $freshBook = $book->fresh();

        if ($autoFinished && $freshBook !== null) {
            BookFinished::dispatch($freshBook);
        }

        return $freshBook ?? $book;
    }
}

<?php

namespace App\Listeners;

use App\Events\BookFinished;
use App\Services\Library\CollectionService;

class UpdateCollectionProgressOnBookFinished
{
    public function __construct(
        private CollectionService $collectionService
    ) {}

    public function handle(BookFinished $event): void
    {
        $this->collectionService->refreshProgressForBook($event->book);
    }
}

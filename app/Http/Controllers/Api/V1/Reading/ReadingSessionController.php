<?php

namespace App\Http\Controllers\Api\V1\Reading;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\Reading\IndexReadingSessionRequest;
use App\Http\Requests\Api\V1\Reading\StoreReadingSessionRequest;
use App\Http\Requests\Api\V1\Reading\UpdateReadingSessionRequest;
use App\Http\Resources\Api\V1\Reading\ReadingSessionResource;
use App\Models\ReadingSession;
use App\Services\Reading\ReadingSessionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

/**
 * Standalone/manual reading-session endpoints (/api/v1/reading-sessions).
 *
 * The primary active reading timer & pause workflow uses the book-scoped
 * BookReadingController endpoints (/api/v1/books/{book}/reading-sessions/*).
 */
class ReadingSessionController extends Controller
{
    public function __construct(
        private ReadingSessionService $readingSessionService
    ) {}

    /**
     * Display a listing of reading sessions.
     */
    public function index(IndexReadingSessionRequest $request): JsonResponse
    {
        $sessions = $this->readingSessionService->listForUser(
            $request->user()->id,
            $request->validated('book_id')
        );

        return response()->success(
            ReadingSessionResource::collection($sessions),
            'Reading sessions retrieved successfully'
        );
    }

    /**
     * Store a newly created reading session.
     */
    public function store(StoreReadingSessionRequest $request): JsonResponse
    {
        Gate::authorize('create', ReadingSession::class);

        $session = $this->readingSessionService->createManualSession(
            $request->user()->id,
            $request->validated()
        );

        return response()->success(
            new ReadingSessionResource($session),
            'Reading session created successfully',
            201
        );
    }

    /**
     * Display the specified reading session.
     */
    public function show(ReadingSession $readingSession): JsonResponse
    {
        Gate::authorize('view', $readingSession);

        return response()->success(
            new ReadingSessionResource($readingSession->load('book')),
            'Reading session retrieved successfully'
        );
    }

    /**
     * Update the specified reading session (typically to finalize it).
     */
    public function update(UpdateReadingSessionRequest $request, ReadingSession $readingSession): JsonResponse
    {
        Gate::authorize('update', $readingSession);

        $updatedSession = $this->readingSessionService->updateManualSession(
            $readingSession,
            $request->validated()
        );

        return response()->success(
            new ReadingSessionResource($updatedSession),
            'Reading session updated successfully'
        );
    }
}

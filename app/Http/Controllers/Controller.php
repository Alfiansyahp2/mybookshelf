<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Pagination\LengthAwarePaginator;

abstract class Controller
{
    /**
     * Return a standardized paginated response while transforming items through a JsonResource class.
     *
     * @param  LengthAwarePaginator<int, mixed>  $paginator
     * @param  class-string<JsonResource>  $resourceClass
     */
    protected function paginatedSuccess(
        LengthAwarePaginator $paginator,
        string $resourceClass,
        string $message = 'Success',
        int $statusCode = 200
    ): JsonResponse {
        $payload = $paginator->toArray();
        $payload['data'] = $resourceClass::collection($paginator->getCollection())->resolve(request());

        return response()->success($payload, $message, $statusCode);
    }

    /**
     * Return a standardized 404 not found error response.
     */
    protected function notFoundResponse(string $message = 'Resource not found'): JsonResponse
    {
        return response()->error($message, null, 404);
    }
}

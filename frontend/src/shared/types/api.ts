import type { components, operations, paths } from "@shared/api/schema";

export type ApiSchemas = components["schemas"];
export type ApiOperations = operations;
export type ApiPaths = paths;

/**
 * Resolve a named request/response schema from generated OpenAPI definitions.
 */
export type SchemaOf<TName extends keyof ApiSchemas> = ApiSchemas[TName];

/**
 * Extract typed query parameters for an OpenAPI operation.
 */
export type OperationQuery<TOp extends keyof ApiOperations> =
    ApiOperations[TOp] extends { parameters: { query?: infer Q } }
        ? NonNullable<Q>
        : never;

/**
 * Extract typed JSON request body for an OpenAPI operation.
 */
export type OperationRequestBody<TOp extends keyof ApiOperations> =
    ApiOperations[TOp] extends {
        requestBody: { content: { "application/json": infer B } };
    }
        ? B
        : never;

export interface AuthUser {
    id: string;
    name: string;
    email: string;
    email_verified_at?: string | null;
    created_at?: string;
}

export interface ApiResponse<T> {
    success: boolean;
    message?: string;
    data: T;
}

export interface PaginatedPayload<T> {
    current_page: number;
    data: T[];
    first_page_url?: string;
    from: number | null;
    last_page: number;
    last_page_url?: string;
    next_page_url?: string | null;
    path?: string;
    per_page: number;
    prev_page_url?: string | null;
    to: number | null;
    total: number;
}

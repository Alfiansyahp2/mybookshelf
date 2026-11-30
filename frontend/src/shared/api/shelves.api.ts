import { apiClient } from "@shared/api/apiClient";
import type {
    SchemaOf,
    Shelf,
    ShelfDecoration,
    ShelfOccupancy,
} from "@shared/types";
import { transformBook, type RawBook } from "./books.api";

type UpdateShelfPayload = Omit<SchemaOf<"UpdateShelfRequest">, "decorations"> & {
    decorations?: ShelfDecoration[] | null;
};

interface RawShelf extends Omit<Shelf, "books"> {
    books?: RawBook[];
}

function transformShelf(raw: RawShelf): Shelf {
    return {
        ...raw,
        books: raw.books ? raw.books.map(transformBook) : [],
    };
}

export const shelvesApi = {
    async getShelves(): Promise<Shelf[]> {
        const response = await apiClient.get("/v1/shelves");
        const shelves: RawShelf[] = response.data?.data || response.data || [];
        return shelves.map(transformShelf);
    },

    async getShelf(id: string): Promise<Shelf> {
        const response = await apiClient.get(`/v1/shelves/${id}`);
        const raw: RawShelf = response.data?.data || response.data;
        return transformShelf(raw);
    },

    async createShelf(shelfData: Partial<Shelf>): Promise<Shelf> {
        const payload: SchemaOf<"StoreShelfRequest"> = {
            name: shelfData.name || "",
            capacity: shelfData.capacity ?? 10,
            order: shelfData.order,
            span: shelfData.span,
        };
        const response = await apiClient.post("/v1/shelves", payload);
        return response.data?.data || response.data;
    },

    async updateShelf(id: string, updates: Partial<Shelf>): Promise<Shelf> {
        const payload: UpdateShelfPayload = {
            name: updates.name,
            capacity: updates.capacity,
            order: updates.order,
            span: updates.span,
            decorations: updates.decorations,
        };
        const response = await apiClient.patch(`/v1/shelves/${id}`, payload);
        return response.data?.data || response.data;
    },

    async updateLayout(
        shelves: SchemaOf<"UpdateShelfLayoutRequest">["shelves"],
    ): Promise<void> {
        const payload: SchemaOf<"UpdateShelfLayoutRequest"> = { shelves };
        await apiClient.put("/v1/shelves/layout", payload);
    },

    async deleteShelf(id: string): Promise<void> {
        await apiClient.delete(`/v1/shelves/${id}`);
    },

    async getOccupancy(id: string): Promise<ShelfOccupancy> {
        const response = await apiClient.get(`/v1/shelves/${id}/occupancy`);
        return response.data?.data || response.data;
    },
};

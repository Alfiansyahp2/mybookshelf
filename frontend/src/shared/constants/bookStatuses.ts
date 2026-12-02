import type { BookStatus } from "@shared/types";

export interface BookStatusDefinition {
    labelKey: string;
    defaultLabel: string;
    shortLabel?: string;
    color: string;
    bg: string;
    border: string;
    dot: string;
    chartColor: string;
    dark: string;
}

export const BOOK_STATUS_CONFIG: Record<BookStatus, BookStatusDefinition> = {
    reading: {
        labelKey: "status.reading",
        defaultLabel: "Sedang Dibaca",
        shortLabel: "Dibaca",
        color: "#065f46",
        bg: "#d1fae5",
        border: "#6ee7b7",
        dot: "#10b981",
        chartColor: "#10b981",
        dark: "#065f46",
    },
    finished: {
        labelKey: "status.finished",
        defaultLabel: "Selesai",
        color: "#1e40af",
        bg: "#dbeafe",
        border: "#93c5fd",
        dot: "#3b82f6",
        chartColor: "#8b5cf6",
        dark: "#4c1d95",
    },
    unread: {
        labelKey: "status.unread",
        defaultLabel: "Belum Dibaca",
        color: "#374151",
        bg: "#f3f4f6",
        border: "#d1d5db",
        dot: "#9ca3af",
        chartColor: "#f59e0b",
        dark: "#78350f",
    },
    wishlist: {
        labelKey: "status.wishlist",
        defaultLabel: "Wishlist",
        color: "#6b21a8",
        bg: "#f3e8ff",
        border: "#c4b5fd",
        dot: "#a855f7",
        chartColor: "#ec4899",
        dark: "#831843",
    },
    borrowed: {
        labelKey: "status.borrowed",
        defaultLabel: "Dipinjam",
        color: "#92400e",
        bg: "#fef3c7",
        border: "#fcd34d",
        dot: "#f59e0b",
        chartColor: "#ef4444",
        dark: "#7f1d1d",
    },
};

export const STATUS_CFG = BOOK_STATUS_CONFIG;

/**
 * Resolve canonical status presentation config with an unread fallback.
 */
export function getBookStatusConfig(status?: string): BookStatusDefinition {
    if (status && status in BOOK_STATUS_CONFIG) {
        return BOOK_STATUS_CONFIG[status as BookStatus];
    }
    return BOOK_STATUS_CONFIG.unread;
}

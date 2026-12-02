import type { Book } from "@shared/types";

/* ── Realistic height variation by book.height ─── */
export const HEIGHT_RATIO: Record<string, number> = {
    short: 0.72, // ~72% of shelf height
    medium: 0.86,
    tall: 0.96,
};

/* ── Width (spine thickness) ──────────────────── */
export const THICKNESS_PX: Record<string, number> = {
    thin: 18,
    regular: 26,
    thick: 38,
};

export const DEFAULT_SPINE_COLORS = ["#8B7355", "#6B5344", "#5C4532"] as const;

/**
 * Calculates physical dimensions (height, width, ratio) of a book on the shelf.
 */
export function getBookDimensions(
    height: string | undefined,
    thickness: string | undefined,
    bookAreaHeight: number
) {
    const ratio = (height ? HEIGHT_RATIO[height] : undefined) ?? 0.86;
    const bookH = Math.round(bookAreaHeight * ratio);
    const bookW = (thickness ? THICKNESS_PX[thickness] : undefined) ?? 28;
    return { bookH, bookW, ratio };
}

/**
 * Safely extracts 3-tier spine gradient colors with fallback palette.
 */
export function getSpineColors(book: Book): [string, string, string] {
    const c0 = book.spineColors?.[0] || DEFAULT_SPINE_COLORS[0];
    const c1 = book.spineColors?.[1] || DEFAULT_SPINE_COLORS[1];
    const c2 = book.spineColors?.[2] || DEFAULT_SPINE_COLORS[2];
    return [c0, c1, c2];
}

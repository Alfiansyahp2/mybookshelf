import { useTranslation } from "react-i18next";

export type BookLoaderSize = "sm" | "md" | "lg";
export type BookLoaderVariant = "section" | "page" | "fullscreen";

export interface BookLoaderProps {
    /** Descriptive status text rendered below the animated book. */
    label?: string;
    /** Optional secondary serif heading / brand title above the label. */
    title?: string;
    /** Displays the subtle "A'Bookshelf" sanctuary brand heading. */
    showBrand?: boolean;
    /** Physical open-book dimensions. */
    size?: BookLoaderSize;
    /** Layout framing (`section` for content areas, `page` for Suspense routes, `fullscreen` for auth boot). */
    variant?: BookLoaderVariant;
    /** Additional wrapper Tailwind classes. */
    className?: string;
}

const DEFAULT_SIZE_FOR_VARIANT: Record<BookLoaderVariant, BookLoaderSize> = {
    section: "md",
    page: "md",
    fullscreen: "lg",
};

const VARIANT_WRAPPER_CLASS: Record<BookLoaderVariant, string> = {
    section:
        "w-full flex items-center justify-center py-16 px-4 bg-transparent",
    page: "min-h-screen min-h-[100dvh] w-full flex items-center justify-center px-4 pt-14 pb-4 bg-transparent",
    fullscreen:
        "min-h-screen min-h-[100dvh] w-full flex items-center justify-center px-6 bg-transparent transition-colors duration-500",
};

/**
 * Signature Warm Teak & Ivory Sanctuary open-book page-flipping loader.
 * Inherits CSS palette custom properties so it adapts cleanly across Light, Dark, and custom palettes.
 */
export function BookLoader({
    label,
    title,
    showBrand = false,
    size,
    variant = "section",
    className = "",
}: BookLoaderProps) {
    const { t } = useTranslation();
    const resolvedSize = size ?? DEFAULT_SIZE_FOR_VARIANT[variant];
    const resolvedLabel = label ?? t("common.loading", "Memuat...");

    return (
        <div
            role="status"
            aria-live="polite"
            aria-label={resolvedLabel}
            className={`${VARIANT_WRAPPER_CLASS[variant]} ${className}`.trim()}
        >
            <div className="flex flex-col items-center text-center gap-2.5">
                <div
                    className={`mbs-book-scene mbs-book-scene--${resolvedSize}`}
                    aria-hidden="true"
                >
                    <div className="mbs-book-halo" />
                    <div className="mbs-book">
                        <div className="mbs-book-ribbon" />
                        <div className="mbs-book-cover">
                            <div className="mbs-book-pages">
                                <div className="mbs-book-half mbs-book-half--left" />
                                <div className="mbs-book-half mbs-book-half--right" />
                                <div className="mbs-book-leaf mbs-book-leaf--1" />
                                <div className="mbs-book-leaf mbs-book-leaf--2" />
                                <div className="mbs-book-leaf mbs-book-leaf--3" />
                            </div>
                        </div>
                    </div>
                </div>

                {(showBrand || title) && (
                    <p
                        className="font-serif font-semibold tracking-wide text-base"
                        style={{ color: "rgb(var(--app-ink-rgb))" }}
                    >
                        {title ?? "A'Bookshelf"}
                    </p>
                )}

                {resolvedLabel && (
                    <p
                        className="text-sm font-medium tracking-wide"
                        style={{ color: "rgb(var(--app-ink-rgb) / 0.72)" }}
                    >
                        {resolvedLabel}
                    </p>
                )}
            </div>
        </div>
    );
}

export interface BookInlineLoaderProps {
    /** Visual contrast (`light` for dark buttons/overlays, `theme` for standard surfaces). */
    tone?: "light" | "theme";
    /** Optional short text next to the miniature flipping book. */
    label?: string;
    className?: string;
}

/**
 * Compact open-book flipping indicator for buttons, uploads, and inline actions.
 */
export function BookInlineLoader({
    tone = "theme",
    label,
    className = "",
}: BookInlineLoaderProps) {
    return (
        <span
            role="status"
            aria-live="polite"
            aria-label={label ?? "Loading"}
            className={`inline-flex items-center justify-center gap-2 ${className}`.trim()}
        >
            <span
                aria-hidden="true"
                className={`mbs-inline-book ${
                    tone === "light" ? "mbs-inline-book--light" : ""
                }`.trim()}
            >
                <span className="mbs-inline-book__left" />
                <span className="mbs-inline-book__right" />
                <span className="mbs-inline-book__leaf" />
            </span>
            {label ? <span className="text-xs font-medium">{label}</span> : null}
        </span>
    );
}

export default BookLoader;

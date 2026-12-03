import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import BookLoader from "@shared/components/ui/BookLoader";
import SEO from "@shared/components/ui/SEO";
import ReadingCalendarModal from "@shared/components/modals/ReadingCalendarModal";
import type { Book, BookStatus } from "@shared/types";
import { useDashboardSummary } from "@shared/hooks/useDashboardSummary";
import { useBooks } from "@shared/hooks/useBooks";
import { useShelves, useUpdateShelfLayout } from "@shared/hooks/useShelves";
import { useBookstore } from "@shared/store/useBookstore";
import Bookshelf from "@shared/components/shelf/Bookshelf";
import MobileCoverGrid from "@shared/components/shelf/MobileCoverGrid";
import AddBookModal from "@shared/components/modals/AddBookModal";
import Pagination from "@shared/components/ui/Pagination";
import LibraryToolbar from "../components/shelf/LibraryToolbar";

export default function LibraryPage() {
    const { t } = useTranslation();
    const {
        selectedBookId,
        isBookDetailOpen,
        toggleBookDetail,
        setSelectedBookId,
    } = useBookstore();
    const { mutate: updateLayout } = useUpdateShelfLayout();
    const [searchParams, setSearchParams] = useSearchParams();

    useEffect(() => {
        const bookId = searchParams.get("book_id") || searchParams.get("book");
        if (bookId) {
            setSelectedBookId(bookId);
            if (!useBookstore.getState().isBookDetailOpen) {
                toggleBookDetail(bookId);
            }
            const nextParams = new URLSearchParams(searchParams);
            nextParams.delete("book_id");
            nextParams.delete("book");
            setSearchParams(nextParams, { replace: true });
        }
    }, [searchParams, setSearchParams, setSelectedBookId, toggleBookDetail]);

    const [activeFilter, setActiveFilter] = useState<string>("all");
    const [page, setPage] = useState<number>(1);
    const [viewMode, setViewMode] = useState<"shelf" | "grid">("shelf");
    const [isEditMode, setIsEditMode] = useState(false);
    const [isAddBookModalOpen, setIsAddBookModalOpen] = useState(false);
    const [isCalendarModalOpen, setIsCalendarModalOpen] = useState(false);
    const [selectedShelfId, setSelectedShelfId] = useState<string | undefined>();
    const [selectedShelfName, setSelectedShelfName] = useState<
        string | undefined
    >();
    const [isFilterExpanded, setIsFilterExpanded] = useState(false);

    const urlSearch = searchParams.get("search")?.trim() || "";
    const filterParams = {
        ...(activeFilter === "all"
            ? {}
            : { status: activeFilter as BookStatus }),
        ...(urlSearch ? { search: urlSearch } : {}),
        per_page: 100,
        page,
    };
    const { data: booksResponse, isLoading, error } = useBooks(filterParams);
    const { data: shelves = [], isLoading: shelvesLoading } = useShelves();
    const { data: summary } = useDashboardSummary();

    if (isLoading || shelvesLoading) {
        return (
            <>
                <SEO title={t("navigation.library", "Library")} />
                <BookLoader
                    variant="page"
                    label={t("library.loading")}
                />
            </>
        );
    }

    if (error) {
        return (
            <div className="flex flex-col items-center justify-center py-20 text-center">
                <SEO title={t("navigation.library", "Library")} />
                <div className="text-5xl mb-4">⚠️</div>
                <h3 className="text-lg font-serif text-darkBrown mb-1">
                    {t("library.error_title")}
                </h3>
                <p className="text-sm text-walnut/60">
                    {t("library.error_desc")}
                </p>
            </div>
        );
    }

    const books: Book[] = booksResponse?.data?.data || [];
    const meta = booksResponse?.data?.meta;
    const overview = summary?.overview;
    const counts = {
        all: overview?.total ?? meta?.total ?? books.length,
        reading: overview?.reading ?? 0,
        finished: overview?.finished ?? 0,
        unread: overview?.unread ?? 0,
        borrowed: overview?.borrowed ?? 0,
    };

    const handleAddBook = (shelfId: string, shelfName?: string) => {
        setSelectedShelfId(shelfId);
        setSelectedShelfName(shelfName);
        setIsAddBookModalOpen(true);
    };

    const handleBookClick = (book: Book) => {
        setSelectedBookId(book.id);
        toggleBookDetail(book.id);
    };

    return (
        <div
            className="px-3 md:px-5 pb-3 md:pb-5 pt-14 md:pt-16 flex flex-col min-h-full relative transition-colors duration-500"
            style={{
                background: "var(--app-wall-bg)",
            }}
        >
            <SEO
                title={t("navigation.library", "Library")}
                description={t(
                    "library.seo_description",
                    "Browse and manage your personal book library.",
                )}
            />
            {/* Plaster / linen wall texture */}
            <div
                style={{
                    position: "absolute",
                    inset: 0,
                    pointerEvents: "none",
                    opacity: 0.18,
                    backgroundImage: `
          repeating-linear-gradient(0deg,  transparent, transparent 5px, rgba(0,0,0,0.02) 5px, rgba(0,0,0,0.02) 6px),
          repeating-linear-gradient(90deg, transparent, transparent 8px, rgba(255,255,255,0.02) 8px, rgba(255,255,255,0.02) 9px)
        `,
                }}
            />

            <LibraryToolbar
                viewMode={viewMode}
                isEditMode={isEditMode}
                activeFilter={activeFilter}
                isFilterExpanded={isFilterExpanded}
                counts={counts}
                onViewModeChange={setViewMode}
                onEditModeChange={setIsEditMode}
                onFilterToggle={() => setIsFilterExpanded((prev) => !prev)}
                onFilterSelect={(filter) => {
                    setActiveFilter(filter);
                    setPage(1);
                }}
                onOpenCalendar={() => setIsCalendarModalOpen(true)}
            />

            {urlSearch && (
                <div className="relative z-10 mb-3 flex items-center justify-between gap-3 px-4 py-2 rounded-xl bg-surface/90 border border-walnut/15 text-xs text-ink shadow-xs">
                    <span>
                        {t("search.results_found", "Search results")}:{" "}
                        <strong>&ldquo;{urlSearch}&rdquo;</strong>{" "}
                        {meta ? `(${meta.total})` : ""}
                    </span>
                    <button
                        type="button"
                        onClick={() => {
                            const nextParams = new URLSearchParams(searchParams);
                            nextParams.delete("search");
                            setSearchParams(nextParams, { replace: true });
                        }}
                        className="text-walnut hover:text-darkBrown font-semibold underline cursor-pointer"
                    >
                        {t("reading.clear_filter", "Clear")}
                    </button>
                </div>
            )}

            {/* Main Library View: Bookshelf or Cover Grid */}
            <div
                className="relative z-0"
                style={{ flex: 1, opacity: isEditMode ? 0.95 : 1 }}
            >
                {viewMode === "shelf" ? (
                    <Bookshelf
                        books={books}
                        shelves={shelves}
                        isEditMode={isEditMode}
                        onSaveLayout={(layoutData) => {
                            updateLayout(layoutData);
                        }}
                        onAddBook={isEditMode ? undefined : handleAddBook}
                        filterStatus={
                            activeFilter === "all" ? undefined : activeFilter
                        }
                        selectedBookId={selectedBookId}
                        isDrawerOpen={isBookDetailOpen}
                        onBookClick={isEditMode ? undefined : handleBookClick}
                    />
                ) : (
                    <MobileCoverGrid
                        shelves={shelves}
                        books={books}
                        onBookClick={handleBookClick}
                        onAddBook={handleAddBook}
                        filterStatus={
                            activeFilter === "all" ? undefined : activeFilter
                        }
                    />
                )}
            </div>

            {meta && meta.last_page > 1 && (
                <Pagination
                    currentPage={meta.current_page}
                    totalPages={meta.last_page}
                    onPageChange={setPage}
                    className="relative z-10 mt-6 mb-2"
                />
            )}

            {books.length === 0 && (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                    <div className="text-5xl mb-3">📚</div>
                    <h3 className="text-lg font-serif text-darkBrown mb-1">
                        {activeFilter === "all"
                            ? t("library.empty.all_title")
                            : t("library.empty.filter_title")}
                    </h3>
                    <p className="text-sm text-walnut/50">
                        {activeFilter === "all"
                            ? t("library.empty.all_desc")
                            : t("library.empty.filter_desc", {
                                  status: t(`library.filters.${activeFilter}`),
                              })}
                    </p>
                </div>
            )}

            <AddBookModal
                isOpen={isAddBookModalOpen}
                onClose={() => setIsAddBookModalOpen(false)}
                shelfId={selectedShelfId}
                shelfName={selectedShelfName}
            />

            <ReadingCalendarModal
                isOpen={isCalendarModalOpen}
                onClose={() => setIsCalendarModalOpen(false)}
                books={summary?.activity_books ?? books}
            />
        </div>
    );
}

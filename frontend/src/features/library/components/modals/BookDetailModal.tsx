import { useState, useEffect, useRef, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, Edit, Clock, Hash, X, Trash2 } from "lucide-react";
import {
    useUpdateProgress,
    useToggleFavorite,
    useUpdateNotes,
    useUpdateRating,
    useStartReading,
    useFinishReading,
    useUpdateBook,
} from "@shared/hooks/useBooks";
import type { Book } from "@shared/types";
import BookDetailLeftPage from "@shared/components/book-details/BookDetailLeftPage";
import BookDetailRightPage, {
    type SessionTabProps,
} from "@shared/components/book-details/BookDetailRightPage";
import { useTranslation } from "react-i18next";

interface BookDetailModalProps {
    book: Book | null;
    isOpen: boolean;
    onClose: () => void;
    onEdit?: (book: Book) => void;
    onDelete?: (bookId: string) => void;
    renderSessionTab?: (props: SessionTabProps) => ReactNode;
}

const STATUS_CFG: Record<
    string,
    { labelKey: string; color: string; bg: string; border: string; dot: string }
> = {
    reading: {
        labelKey: "status.reading",
        color: "#065f46",
        bg: "#d1fae5",
        border: "#6ee7b7",
        dot: "#10b981",
    },
    finished: {
        labelKey: "status.finished",
        color: "#1e40af",
        bg: "#dbeafe",
        border: "#93c5fd",
        dot: "#3b82f6",
    },
    unread: {
        labelKey: "status.unread",
        color: "#374151",
        bg: "#f3f4f6",
        border: "#d1d5db",
        dot: "#9ca3af",
    },
    wishlist: {
        labelKey: "status.wishlist",
        color: "#6b21a8",
        bg: "#f3e8ff",
        border: "#c4b5fd",
        dot: "#a855f7",
    },
    borrowed: {
        labelKey: "status.borrowed",
        color: "#92400e",
        bg: "#fef3c7",
        border: "#fcd34d",
        dot: "#f59e0b",
    },
};

type RightTab = "progress" | "session" | "notes" | "info";

export default function BookDetailModal({
    book,
    isOpen,
    onClose,
    onEdit,
    onDelete,
    renderSessionTab,
}: BookDetailModalProps) {
    const { t } = useTranslation();
    const updateProgress = useUpdateProgress();
    const toggleFavorite = useToggleFavorite();
    const updateNotes = useUpdateNotes();
    const updateRating = useUpdateRating();
    const startReading = useStartReading();
    const finishReading = useFinishReading();
    const updateBook = useUpdateBook();

    const [userRating, setUserRating] = useState(0);
    const [userNotes, setUserNotes] = useState("");
    const [isEditingNotes, setIsEditingNotes] = useState(false);
    const [tempNotes, setTempNotes] = useState("");
    const [activeTab, setActiveTab] = useState<RightTab>("progress");
    const [showMarkAsReadDatePicker, setShowMarkAsReadDatePicker] =
        useState(false);
    const [markAsReadDate, setMarkAsReadDate] = useState(
        new Date().toISOString().split("T")[0],
    );
    const [mobilePage, setMobilePage] = useState<"left" | "right">("left");

    // Sync data that might update from background, but don't interrupt typing
    useEffect(() => {
        if (book) {
            setUserRating(book.personalRating || 0);
            setUserNotes(book.personalNotes || "");
            if (!isEditingNotes) {
                setTempNotes(book.personalNotes || "");
            }
        }
    }, [book, isEditingNotes]);

    const bookId = book?.id;
    const bookStatus = book?.status;
    const lastInitKeyRef = useRef<string | null>(null);

    // Set initial tab ONLY when modal opens for a specific book
    useEffect(() => {
        if (!isOpen || !bookId) {
            lastInitKeyRef.current = null;
            return;
        }
        if (lastInitKeyRef.current === bookId) return;
        lastInitKeyRef.current = bookId;
        setIsEditingNotes(false);
        if (bookStatus === "reading" || bookStatus === "finished") {
            setActiveTab("progress");
        } else {
            setActiveTab("info");
        }
    }, [isOpen, bookId, bookStatus]);

    if (!book) return null;

    const baseCfg = STATUS_CFG[book.status] ?? STATUS_CFG["unread"];
    const cfg = { ...baseCfg, label: t(baseCfg.labelKey) };
    const progress =
        book.pages && book.pages > 0
            ? Math.round(((book.currentPage || 0) / book.pages) * 100)
            : 0;
    const c0 = book.spineColors?.[0] || "#8B7355";
    const c1 = book.spineColors?.[1] || "#6B5344";
    const c2 = book.spineColors?.[2] || "#5C4532";

    const tabs: { id: RightTab; label: string; icon: React.ReactNode }[] = [
        {
            id: "progress",
            label: t("bookDetail.tabs.progress", "Progress"),
            icon: <BookOpen className="w-3.5 h-3.5" />,
        },
        {
            id: "session",
            label: t("bookDetail.tabs.session", "Sesi"),
            icon: <Clock className="w-3.5 h-3.5" />,
        },
        {
            id: "notes",
            label: t("bookDetail.tabs.notes", "Catatan"),
            icon: <Edit className="w-3.5 h-3.5" />,
        },
        {
            id: "info",
            label: t("bookDetail.tabs.info", "Info"),
            icon: <Hash className="w-3.5 h-3.5" />,
        },
    ];
    const tabIdx = tabs.findIndex((t) => t.id === activeTab);

    // ── handlers ───────────────────────────────────────────────
    const handleFav = () => toggleFavorite.mutate(book.id);
    const handleRating = (r: number) => {
        setUserRating(r);
        updateRating.mutate({ id: book.id, rating: r });
    };
    const handleProgress = (p: number) =>
        updateProgress.mutate({ id: book.id, currentPage: p });
    const handleNotes = () => {
        updateNotes.mutate({ id: book.id, notes: tempNotes });
        setUserNotes(tempNotes);
        setIsEditingNotes(false);
    };
    const handleStart = () => {
        if (book.status === "unread") startReading.mutate(book.id);
    };
    const handleFinish = () => {
        if (book.status === "reading") {
            const today = new Date().toISOString().split("T")[0];
            const dates = book.readDates ? [...book.readDates] : [];
            if (!dates.includes(today)) {
                dates.push(today);
                dates.sort(
                    (a, b) => new Date(b).getTime() - new Date(a).getTime(),
                );
            }
            finishReading.mutate(book.id, {
                onSuccess: () => {
                    updateBook.mutate({
                        id: book.id,
                        updates: {
                            readDates: dates,
                            finishedDate: new Date().toISOString(),
                        },
                    });
                },
            });
        }
    };

    const handleAddReadDate = (date: string) => {
        const dates = book.readDates ? [...book.readDates] : [];
        if (!dates.includes(date)) {
            dates.push(date);
            dates.sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
            updateBook.mutate({
                id: book.id,
                updates: {
                    readDates: dates,
                    progress: 100,
                    status: "finished",
                    finishedDate: new Date(date).toISOString(),
                },
            });
        }
    };

    const handleRemoveReadDate = (date: string) => {
        if (!book.readDates) return;
        const dates = book.readDates.filter((d) => d !== date);
        updateBook.mutate({
            id: book.id,
            updates: {
                readDates: dates,
            },
        });
    };

    const handleMarkAsReadNow = () => {
        const dates = book.readDates ? [...book.readDates] : [];
        if (!dates.includes(markAsReadDate)) {
            dates.push(markAsReadDate);
            dates.sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
        }
        updateBook.mutate({
            id: book.id,
            updates: {
                status: "finished",
                progress: 100,
                finishedDate: new Date(markAsReadDate).toISOString(),
                readDates: dates,
            },
        });
        setShowMarkAsReadDatePicker(false);
    };

    const handleMobileSetActiveTab = (tab: RightTab) => {
        setActiveTab(tab);
        setMobilePage("right");
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* ── Backdrop ───────────────────────────────────── */}
                    <motion.div
                        key="bd"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        onClick={onClose}
                        className="fixed inset-0 z-50"
                        style={{
                            background: "rgba(10,5,0,0.82)",
                            backdropFilter: "blur(6px)",
                        }}
                    />

                    {/* ── Outer centering wrapper ─────────────────────── */}
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 pointer-events-none">
                        {/* ── Perspective container ─────────────────────── */}
                        <div
                            className="pointer-events-auto w-full max-w-[94vw] sm:max-w-xl md:max-w-5xl"
                            style={{
                                perspective: "1800px",
                                perspectiveOrigin: "50% 50%",
                            }}
                        >
                            <motion.div
                                key="outer"
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                transition={{ duration: 0.22 }}
                                className="flex flex-col relative rounded-2xl border-2 border-[#8b643c]/30 overflow-hidden"
                                style={{
                                    boxShadow:
                                        "0 32px 72px rgba(0,0,0,0.65), 0 8px 24px rgba(0,0,0,0.35), inset 0 0 0 1px rgba(139, 115, 85, 0.25)",
                                    height: "88vh",
                                    maxHeight: "600px",
                                    background: "#fdfbf7", // Hardcover inner background
                                }}
                            >
                                {/* Mobile 2-Page Switcher Bar */}
                                <div className="md:hidden flex items-center justify-between px-3 py-2 bg-[#0f172a] text-[#f8fafc] border-b border-slate-700/60 shrink-0 z-40">
                                    <div className="flex items-center gap-1.5">
                                        <button
                                            onClick={() => setMobilePage("left")}
                                            className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all flex items-center gap-1 ${mobilePage === "left"
                                                ? "bg-indigo-600 text-white shadow-sm"
                                                : "text-[#f8fafc]/70 hover:text-white"
                                                }`}
                                        >
                                            <span>Cover</span>
                                        </button>
                                        <button
                                            onClick={() => setMobilePage("right")}
                                            className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all flex items-center gap-1 ${mobilePage === "right"
                                                ? "bg-indigo-600 text-white shadow-sm"
                                                : "text-[#f8fafc]/70 hover:text-white"
                                                }`}
                                        >
                                            <span>Progress</span>
                                        </button>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        {onEdit && (
                                            <button
                                                onClick={() => onEdit(book)}
                                                className="p-1.5 rounded-full hover:bg-white/10 text-amber-200 transition-colors"
                                                title={t("bookDetail.actions.edit", "Edit")}
                                            >
                                                <Edit className="w-3.5 h-3.5" />
                                            </button>
                                        )}
                                        {onDelete && (
                                            <button
                                                onClick={() => {
                                                    if (
                                                        window.confirm(
                                                            t(
                                                                "bookDetail.confirm_delete",
                                                                'Hapus "{{title}}"?',
                                                                { title: book.title },
                                                            ),
                                                        )
                                                    ) {
                                                        onDelete(book.id);
                                                        onClose();
                                                    }
                                                }}
                                                className="p-1.5 rounded-full hover:bg-white/10 text-red-400 transition-colors"
                                                title={t("bookDetail.actions.delete", "Hapus")}
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        )}
                                        <button
                                            onClick={onClose}
                                            className="p-1 rounded-full hover:bg-white/10 text-white ml-0.5"
                                            aria-label="Tutup"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>

                                {/* Book Spine / Center Fold Shadow (Desktop) */}
                                <div className="hidden md:block absolute top-0 bottom-0 left-[42%] -ml-8 w-16 bg-gradient-to-r from-transparent via-black/20 to-transparent pointer-events-none z-30" />

                                {/* Desktop 2-Page Side-by-Side Spread */}
                                <div className="hidden md:flex w-full h-full flex-row overflow-hidden">
                                    <BookDetailLeftPage
                                        book={book}
                                        c0={c0}
                                        c1={c1}
                                        c2={c2}
                                        cfg={cfg}
                                        progress={progress}
                                        userRating={userRating}
                                        handleRating={handleRating}
                                        handleFav={handleFav}
                                        handleStart={handleStart}
                                        handleFinish={handleFinish}
                                        toggleFavoritePending={
                                            toggleFavorite.isPending
                                        }
                                        startReadingPending={startReading.isPending}
                                        finishReadingPending={
                                            finishReading.isPending
                                        }
                                        updateBookPending={updateBook.isPending}
                                        setActiveTab={handleMobileSetActiveTab}
                                        setShowMarkAsReadDatePicker={
                                            setShowMarkAsReadDatePicker
                                        }
                                        updateBookMutate={updateBook.mutate}
                                    />

                                    <BookDetailRightPage
                                        book={book}
                                        c0={c0}
                                        c1={c1}
                                        c2={c2}
                                        tabs={tabs}
                                        activeTab={activeTab}
                                        setActiveTab={setActiveTab}
                                        tabIdx={tabIdx}
                                        onEdit={onEdit}
                                        onDelete={onDelete}
                                        onClose={onClose}
                                        showMarkAsReadDatePicker={
                                            showMarkAsReadDatePicker
                                        }
                                        setShowMarkAsReadDatePicker={
                                            setShowMarkAsReadDatePicker
                                        }
                                        markAsReadDate={markAsReadDate}
                                        setMarkAsReadDate={setMarkAsReadDate}
                                        handleStart={handleStart}
                                        handleMarkAsReadNow={handleMarkAsReadNow}
                                        handleProgress={handleProgress}
                                        handleAddReadDate={handleAddReadDate}
                                        handleRemoveReadDate={handleRemoveReadDate}
                                        userNotes={userNotes}
                                        tempNotes={tempNotes}
                                        isEditingNotes={isEditingNotes}
                                        setTempNotes={setTempNotes}
                                        setIsEditingNotes={setIsEditingNotes}
                                        handleNotes={handleNotes}
                                        startReadingPending={startReading.isPending}
                                        updateBookPending={updateBook.isPending}
                                        updateNotes={updateNotes}
                                        updateProgress={updateProgress}
                                        renderSessionTab={renderSessionTab}
                                    />
                                </div>

                                {/* Mobile Flippable 2-Page View */}
                                <div className="flex md:hidden w-full h-full flex-col overflow-hidden relative">
                                    <AnimatePresence mode="wait">
                                        {mobilePage === "left" ? (
                                            <motion.div
                                                key="mobile-left-app"
                                                initial={{ opacity: 0, x: -20 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                exit={{ opacity: 0, x: -20 }}
                                                transition={{ duration: 0.2 }}
                                                className="w-full h-full flex flex-col overflow-hidden"
                                            >
                                                <BookDetailLeftPage
                                                    book={book}
                                                    c0={c0}
                                                    c1={c1}
                                                    c2={c2}
                                                    cfg={cfg}
                                                    progress={progress}
                                                    userRating={userRating}
                                                    handleRating={handleRating}
                                                    handleFav={handleFav}
                                                    handleStart={handleStart}
                                                    handleFinish={handleFinish}
                                                    toggleFavoritePending={
                                                        toggleFavorite.isPending
                                                    }
                                                    startReadingPending={startReading.isPending}
                                                    finishReadingPending={
                                                        finishReading.isPending
                                                    }
                                                    updateBookPending={updateBook.isPending}
                                                    setActiveTab={handleMobileSetActiveTab}
                                                    setShowMarkAsReadDatePicker={
                                                        setShowMarkAsReadDatePicker
                                                    }
                                                    updateBookMutate={updateBook.mutate}
                                                />
                                            </motion.div>
                                        ) : (
                                            <motion.div
                                                key="mobile-right-app"
                                                initial={{ opacity: 0, x: 20 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                exit={{ opacity: 0, x: 20 }}
                                                transition={{ duration: 0.2 }}
                                                className="w-full h-full flex flex-col overflow-hidden"
                                            >
                                                <BookDetailRightPage
                                                    book={book}
                                                    c0={c0}
                                                    c1={c1}
                                                    c2={c2}
                                                    tabs={tabs}
                                                    activeTab={activeTab}
                                                    setActiveTab={setActiveTab}
                                                    tabIdx={tabIdx}
                                                    onEdit={onEdit}
                                                    onDelete={onDelete}
                                                    onClose={onClose}
                                                    showMarkAsReadDatePicker={
                                                        showMarkAsReadDatePicker
                                                    }
                                                    setShowMarkAsReadDatePicker={
                                                        setShowMarkAsReadDatePicker
                                                    }
                                                    markAsReadDate={markAsReadDate}
                                                    setMarkAsReadDate={setMarkAsReadDate}
                                                    handleStart={handleStart}
                                                    handleMarkAsReadNow={handleMarkAsReadNow}
                                                    handleProgress={handleProgress}
                                                    handleAddReadDate={handleAddReadDate}
                                                    handleRemoveReadDate={handleRemoveReadDate}
                                                    userNotes={userNotes}
                                                    tempNotes={tempNotes}
                                                    isEditingNotes={isEditingNotes}
                                                    setTempNotes={setTempNotes}
                                                    setIsEditingNotes={setIsEditingNotes}
                                                    handleNotes={handleNotes}
                                                    startReadingPending={startReading.isPending}
                                                    updateBookPending={updateBook.isPending}
                                                    updateNotes={updateNotes}
                                                    updateProgress={updateProgress}
                                                    renderSessionTab={renderSessionTab}
                                                />
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            </motion.div>
                        </div>
                    </div>
                </>
            )}
        </AnimatePresence>
    );
}

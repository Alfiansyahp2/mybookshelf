import { motion, AnimatePresence } from "framer-motion";
import { X, BookOpen } from "lucide-react";
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useCreateBook } from "@shared/hooks/useBooks";
import { useNotifications } from "@shared/store/useNotificationStore";
import BookBasicInfoInput from "../book-form/BookBasicInfoInput";
import BookAppearanceInput from "../book-form/BookAppearanceInput";
import BookPurchaseInput from "../book-form/BookPurchaseInput";
import BookStatusInput from "../book-form/BookStatusInput";
import type { BookFormData } from "../book-form/types";
import { useTranslation } from "react-i18next";
import type { Book } from "@shared/types";

interface AddBookModalProps {
    isOpen: boolean;
    onClose: () => void;
    shelfId?: string;
    shelfName?: string;
    initialStatus?: Book["status"];
}

export default function AddBookModal({
    isOpen,
    onClose,
    shelfId,
    shelfName,
    initialStatus = "unread",
}: AddBookModalProps) {
    const { t } = useTranslation();
    const createBook = useCreateBook();

    useEffect(() => {
        const mainContainer = document.getElementById("main-scroll-container");
        if (!mainContainer) return;

        if (isOpen) {
            mainContainer.style.overflow = "hidden";
        } else {
            mainContainer.style.overflow = "auto";
        }
        return () => {
            mainContainer.style.overflow = "auto";
        };
    }, [isOpen]);

    const [formData, setFormData] = useState<BookFormData>({
        title: "",
        author: "",
        isbn: "",
        genres: [],
        language: "Indonesian",
        status: initialStatus,
        publisher: "",
        publishYear: new Date().getFullYear().toString(),
        pages: "0",
        format: "paperback",
        height: "medium",
        thickness: "regular",
        color1: "#8B7355",
        color2: "#6B5344",
        color3: "#5C4532",
        purchaseDate: new Date().toISOString().split("T")[0],
        purchasePrice: "",
        purchaseCurrency: "IDR",
        purchaseLocation: "",
        acquisitionType: "purchased",
        giftFrom: "",
        borrowedFrom: "",
        borrowedBy: "",
        borrowedDate: new Date().toISOString().split("T")[0],
        dueDate: "",
    });

    useEffect(() => {
        if (isOpen) {
            setFormData((prev) => ({ ...prev, status: initialStatus }));
        }
    }, [isOpen, initialStatus]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!shelfId && formData.status !== "wishlist") {
            useNotifications.getState().addNotification({
                title: t("add_book.shelf_required_title", "Rak belum dipilih"),
                message: t(
                    "add_book.alert_shelf",
                    "Pilih rak terlebih dahulu!",
                ),
                type: "warning",
            });
            return;
        }

        // Create book object for API
        const bookData = {
            title: formData.title,
            author: formData.author,
            shelfId: shelfId || undefined,
            status: formData.status,
            pages: formData.pages ? parseInt(formData.pages) : 0,
            currentPage: 0,
            isbn: formData.isbn,
            genre: formData.genres.join(", "),
            language: formData.language,
            publisher: formData.publisher,
            publishYear: formData.publishYear
                ? parseInt(formData.publishYear)
                : undefined,
            format: formData.format,
            height: formData.height,
            thickness: formData.thickness,
            spineColors: [
                formData.color1,
                formData.color2,
                formData.color3,
            ] as [string, string, string],
            purchaseDate: formData.purchaseDate,
            purchasePrice:
                formData.acquisitionType !== "purchased"
                    ? undefined
                    : formData.purchasePrice
                        ? parseFloat(formData.purchasePrice)
                        : undefined,
            purchaseCurrency: formData.purchaseCurrency,
            purchaseLocation:
                formData.acquisitionType === "purchased"
                    ? formData.purchaseLocation
                    : formData.acquisitionType === "gift" && formData.giftFrom
                        ? `Gift from: ${formData.giftFrom}`
                        : formData.acquisitionType === "borrowed" && formData.borrowedFrom
                            ? `Borrowed from: ${formData.borrowedFrom}`
                            : undefined,
            isGift: formData.acquisitionType === "gift",
            borrowedBy:
                formData.status === "borrowed" ? formData.borrowedBy : "",
            borrowedDate:
                formData.status === "borrowed" ? formData.borrowedDate : "",
            dueDate:
                formData.status === "borrowed" && formData.dueDate
                    ? formData.dueDate
                    : "",
        };

        createBook.mutate(bookData);
        onClose();

        // Reset form
        setFormData({
            title: "",
            author: "",
            isbn: "",
            genres: [],
            language: "Indonesian",
            status: initialStatus,
            publisher: "",
            publishYear: new Date().getFullYear().toString(),
            pages: "0",
            format: "paperback",
            height: "medium",
            thickness: "regular",
            color1: "#8B7355",
            color2: "#6B5344",
            color3: "#5C4532",
            purchaseDate: new Date().toISOString().split("T")[0],
            purchasePrice: "",
            purchaseCurrency: "IDR",
            purchaseLocation: "",
            acquisitionType: "purchased",
            giftFrom: "",
            borrowedFrom: "",
            borrowedBy: "",
            borrowedDate: new Date().toISOString().split("T")[0],
            dueDate: "",
        });
    };

    if (!isOpen) return null;

    const modalContent = (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
                    />

                    {/* Modal */}
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            transition={{
                                type: "spring",
                                damping: 20,
                                stiffness: 300,
                            }}
                            className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col"
                        >
                            {/* Header */}
                            <div className="flex items-center justify-between p-6 border-b border-walnut/10 bg-gradient-to-r from-walnut/5 to-transparent">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-walnut/10 rounded-xl flex items-center justify-center">
                                        <BookOpen className="w-5 h-5 text-walnut" />
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-serif font-semibold text-darkBrown">
                                            {t("add_book.title")}
                                        </h2>
                                        {shelfName && (
                                            <p className="text-sm text-walnut/60">
                                                {t("add_book.to_shelf", {
                                                    shelfName,
                                                })}
                                            </p>
                                        )}
                                    </div>
                                </div>
                                <button
                                    onClick={onClose}
                                    className="w-8 h-8 bg-walnut/10 hover:bg-walnut/20 rounded-lg flex items-center justify-center transition-colors"
                                >
                                    <X className="w-4 h-4 text-walnut" />
                                </button>
                            </div>

                            {/* Form */}
                            <div className="flex-1 overflow-y-auto p-6">
                                <form
                                    id="add-book-form"
                                    onSubmit={handleSubmit}
                                    className="space-y-6"
                                >
                                    <BookBasicInfoInput
                                        formData={formData}
                                        setFormData={setFormData}
                                    />
                                    <BookStatusInput
                                        formData={formData}
                                        setFormData={setFormData}
                                    />
                                    <BookAppearanceInput
                                        formData={formData}
                                        setFormData={setFormData}
                                    />
                                    <BookPurchaseInput
                                        formData={formData}
                                        setFormData={setFormData}
                                    />
                                </form>
                            </div>

                            {/* Footer */}
                            <div className="flex items-center justify-end gap-3 p-6 border-t border-walnut/10 bg-cream/30">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="px-6 py-2.5 bg-white border border-walnut/20 rounded-xl text-sm font-medium text-walnut hover:bg-walnut/5 transition-colors"
                                >
                                    {t("add_book.cancel")}
                                </button>
                                <button
                                    form="add-book-form"
                                    type="submit"
                                    disabled={createBook.isPending}
                                    className="px-6 py-2.5 bg-walnut text-white rounded-xl text-sm font-medium hover:bg-darkBrown transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {createBook.isPending ? (
                                        <>{t("add_book.saving")}</>
                                    ) : (
                                        <>
                                            <BookOpen className="w-4 h-4" />
                                            {t("add_book.save")}
                                        </>
                                    )}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                </>
            )}
        </AnimatePresence>
    );

    return createPortal(modalContent, document.body);
}

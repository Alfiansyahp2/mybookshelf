import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { devError } from "@shared/lib/logger";
import { useBooks } from "@shared/hooks/useBooks";
import { useNotifications } from "@shared/store/useNotificationStore";
import {
    useCreateExpense,
    useUpdateExpense,
    useDeleteExpense,
    useUploadReceipt,
} from "@features/accounting/hooks/useExpenses";
import { useExpenseCategories } from "@features/accounting/hooks/useExpenseCategories";
import { expensesApi } from "@features/accounting/api/accounting.api";
import type { Expense, ExpenseFormData } from "@features/accounting/types/accounting";
import { createDefaultExpenseFormData } from "./types";

interface UseExpenseModalFormParams {
    isOpen: boolean;
    onClose: () => void;
    expense?: Expense | null;
    mode: "create" | "edit";
}

function mapExpenseToFormData(expense: Expense): ExpenseFormData {
    return {
        title: expense.title,
        description: expense.description || "",
        amount: expense.amount,
        currency: expense.currency,
        category_id: expense.category_id || "",
        payment_method: expense.payment_method,
        expense_date: expense.expense_date.split("T")[0],
        is_recurring: expense.is_recurring,
        recurring_period: expense.recurring_period || "monthly",
        book_id: expense.book_id || "",
        vendor: expense.vendor || "",
        location: expense.location || "",
        has_reminder: expense.has_reminder,
        reminder_date: expense.reminder_date
            ? expense.reminder_date.split("T")[0]
            : "",
        status: expense.status,
    };
}

export function useExpenseModalForm({
    isOpen,
    onClose,
    expense,
    mode,
}: UseExpenseModalFormParams) {
    const { t } = useTranslation();
    const createExpense = useCreateExpense();
    const updateExpense = useUpdateExpense();
    const deleteExpense = useDeleteExpense();
    const uploadReceipt = useUploadReceipt();
    const { data: categories = [] } = useExpenseCategories();
    const { data: booksResponse } = useBooks(
        { per_page: 100 },
        { enabled: isOpen },
    );

    const books = Array.isArray(booksResponse?.data?.data)
        ? booksResponse.data.data
        : Array.isArray(booksResponse?.data)
          ? booksResponse.data
          : Array.isArray(booksResponse)
            ? booksResponse
            : [];

    const [formData, setFormData] = useState<ExpenseFormData>(
        createDefaultExpenseFormData,
    );
    const [receiptFile, setReceiptFile] = useState<File | null>(null);
    const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (!isOpen) return;

        if (mode === "edit" && expense) {
            setFormData(mapExpenseToFormData(expense));
        } else {
            setFormData(createDefaultExpenseFormData());
        }
        setReceiptFile(null);
        setReceiptPreview(null);

        if (mode === "edit" && expense?.has_receipt) {
            expensesApi
                .getReceipt(expense.id)
                .then((res) => {
                    const url =
                        res?.temporary_url || res?.url || res?.data || null;
                    if (url) {
                        setReceiptPreview(url);
                    }
                })
                .catch(() => {
                    // Receipt unavailable or expired; leave empty preview cleanly
                });
        }
    }, [isOpen, mode, expense]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            let savedExpenseId = expense?.id;
            if (mode === "create") {
                const created = await createExpense.mutateAsync(formData);
                savedExpenseId = created?.id;
            } else {
                const updated = await updateExpense.mutateAsync({
                    id: expense!.id,
                    data: formData,
                });
                savedExpenseId = updated?.id || expense!.id;
            }

            if (receiptFile && savedExpenseId) {
                await uploadReceipt.mutateAsync({
                    id: savedExpenseId,
                    receiptData: receiptFile,
                });
            }

            onClose();
        } catch (error) {
            devError("Error submitting expense:", error);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleReceiptChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setReceiptFile(file);
        const reader = new FileReader();
        reader.onload = () => {
            setReceiptPreview(reader.result as string);
        };
        reader.readAsDataURL(file);
    };

    const handleRemoveReceipt = () => {
        setReceiptFile(null);
        setReceiptPreview(null);
    };

    const handleDelete = async () => {
        if (
            !expense ||
            !window.confirm(
                t(
                    "accounting.expense_modal.confirm_delete",
                    "Are you sure you want to delete this expense?",
                ),
            )
        ) {
            return;
        }

        try {
            await deleteExpense.mutateAsync(expense.id);
            onClose();
        } catch (error) {
            devError("Error deleting expense:", error);
            const message =
                error instanceof Error ? error.message : String(error);
            useNotifications.getState().addNotification({
                title: t("common.error", "Gagal"),
                message: t(
                    "accounting.expense_modal.delete_error",
                    "Gagal menghapus pengeluaran: {{message}}",
                    { message },
                ),
                type: "warning",
            });
        }
    };

    return {
        formData,
        setFormData,
        categories,
        books,
        receiptPreview,
        isSubmitting,
        isDeleting: deleteExpense.isPending,
        handleSubmit,
        handleReceiptChange,
        handleRemoveReceipt,
        handleDelete,
    };
}

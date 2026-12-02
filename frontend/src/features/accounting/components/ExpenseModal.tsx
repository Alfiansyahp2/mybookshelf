import Modal from "@shared/components/ui/Modal";
import { Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Expense } from "../types/accounting";
import { useExpenseModalForm } from "./expense-form/useExpenseModalForm";
import ExpenseBasicFields from "./expense-form/ExpenseBasicFields";
import ExpenseDetailsFields from "./expense-form/ExpenseDetailsFields";
import ExpenseReceiptUpload from "./expense-form/ExpenseReceiptUpload";

interface ExpenseModalProps {
    isOpen: boolean;
    onClose: () => void;
    expense?: Expense | null;
    mode?: "create" | "edit";
}

export default function ExpenseModal({
    isOpen,
    onClose,
    expense,
    mode = "create",
}: ExpenseModalProps) {
    const { t } = useTranslation();
    const {
        formData,
        setFormData,
        categories,
        books,
        receiptPreview,
        isSubmitting,
        isDeleting,
        handleSubmit,
        handleReceiptChange,
        handleRemoveReceipt,
        handleDelete,
    } = useExpenseModalForm({ isOpen, onClose, expense, mode });

    if (!isOpen) return null;

    const modalTitle =
        mode === "create"
            ? t("accounting.expense_modal.add_new", "Add New Expense")
            : t("accounting.expense_modal.edit", "Edit Expense");

    const modalFooter = (
        <div className="flex items-center gap-4 w-full">
            {mode === "edit" && (
                <button
                    type="button"
                    onClick={handleDelete}
                    disabled={isDeleting}
                    className="w-10 h-10 bg-transparent text-red-400 hover:bg-red-50 hover:text-red-500 rounded-xl flex items-center justify-center transition-colors mr-auto"
                    title={t("common.delete", "Delete")}
                >
                    <Trash2 className="w-5 h-5" />
                </button>
            )}
            <div className={mode === "create" ? "flex-1" : ""} />
            <button
                type="button"
                onClick={onClose}
                className="px-6 py-2 border border-walnut/20 text-walnut rounded-lg hover:bg-walnut/5 transition-colors ml-auto"
            >
                {t("accounting.expense_modal.cancel", "Cancel")}
            </button>
            <button
                type="submit"
                form="expense-form"
                disabled={isSubmitting}
                className="px-6 py-2 bg-walnut text-cream rounded-lg hover:bg-darkBrown disabled:opacity-50 transition-colors flex items-center gap-2"
            >
                {isSubmitting ? (
                    t("accounting.expense_modal.saving", "Saving...")
                ) : (
                    <>
                        {mode === "create"
                            ? t(
                                  "accounting.expense_modal.create_btn",
                                  "Create Expense",
                              )
                            : t(
                                  "accounting.expense_modal.update_btn",
                                  "Update Expense",
                              )}
                    </>
                )}
            </button>
        </div>
    );

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={modalTitle}
            size="lg"
            footer={modalFooter}
            contentClassName="!p-0"
        >
            <form
                id="expense-form"
                onSubmit={handleSubmit}
                className="p-6 space-y-6"
            >
                <ExpenseBasicFields
                    formData={formData}
                    setFormData={setFormData}
                    categories={categories}
                    books={books}
                />
                <ExpenseDetailsFields
                    formData={formData}
                    setFormData={setFormData}
                />
                <ExpenseReceiptUpload
                    receiptPreview={receiptPreview}
                    onReceiptChange={handleReceiptChange}
                    onRemoveReceipt={handleRemoveReceipt}
                />
            </form>
        </Modal>
    );
}

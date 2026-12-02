import { Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import Modal from "@shared/components/ui/Modal";

interface DeleteExpenseModalProps {
    isOpen: boolean;
    isDeleting: boolean;
    onClose: () => void;
    onConfirm: () => void;
}

export default function DeleteExpenseModal({
    isOpen,
    isDeleting,
    onClose,
    onConfirm,
}: DeleteExpenseModalProps) {
    const { t } = useTranslation();

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t(
                "accounting.expense_list.delete_title",
                "Hapus Pengeluaran",
            )}
            size="sm"
            contentClassName="!p-0"
            footer={
                <div className="flex justify-end gap-3 w-full">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 rounded-xl text-sm font-bold text-walnut bg-walnut/10 hover:bg-walnut/20 transition-colors"
                    >
                        {t("common.cancel", "Batal")}
                    </button>
                    <button
                        onClick={onConfirm}
                        disabled={isDeleting}
                        className="px-4 py-2 rounded-xl text-sm font-bold text-white bg-red-600/90 hover:bg-red-600 transition-colors shadow-sm disabled:opacity-50"
                    >
                        {t("common.delete", "Hapus")}
                    </button>
                </div>
            }
        >
            <div className="p-6 text-center">
                <Trash2 className="w-12 h-12 text-red-400 mx-auto mb-4" />
                <p className="text-walnut/80 text-sm">
                    {t(
                        "accounting.expense_list.confirm_delete",
                        "Are you sure you want to delete this expense?",
                    )}
                </p>
            </div>
        </Modal>
    );
}

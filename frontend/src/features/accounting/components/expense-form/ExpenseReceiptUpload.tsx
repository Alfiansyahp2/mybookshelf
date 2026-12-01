import { Receipt } from "lucide-react";
import { useTranslation } from "react-i18next";

interface ExpenseReceiptUploadProps {
    receiptPreview: string | null;
    onReceiptChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onRemoveReceipt: () => void;
}

export default function ExpenseReceiptUpload({
    receiptPreview,
    onReceiptChange,
    onRemoveReceipt,
}: ExpenseReceiptUploadProps) {
    const { t } = useTranslation();

    return (
        <div>
            <label className="block text-sm font-medium text-darkBrown mb-2">
                {t(
                    "accounting.expense_modal.receipt",
                    "Receipt/Proof of Purchase",
                )}
            </label>
            <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center hover:border-walnut transition-colors">
                {receiptPreview ? (
                    <div className="space-y-4">
                        <img
                            src={receiptPreview}
                            alt="Receipt preview"
                            className="max-h-40 mx-auto rounded"
                        />
                        <button
                            type="button"
                            onClick={onRemoveReceipt}
                            className="text-sm text-red-600 hover:text-red-700"
                        >
                            {t(
                                "accounting.expense_modal.remove_receipt",
                                "Remove receipt",
                            )}
                        </button>
                    </div>
                ) : (
                    <div>
                        <Receipt className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                        <label className="cursor-pointer">
                            <span className="text-walnut hover:text-darkBrown font-medium">
                                {t(
                                    "accounting.expense_modal.upload_receipt",
                                    "Upload receipt",
                                )}
                            </span>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={onReceiptChange}
                                className="hidden"
                            />
                        </label>
                        <p className="text-sm text-gray-500 mt-2">
                            {t(
                                "accounting.expense_modal.receipt_format",
                                "PNG, JPG up to 10MB",
                            )}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}

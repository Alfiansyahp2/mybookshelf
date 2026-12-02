import { motion } from "framer-motion";
import { Edit, Trash2, Receipt, BookOpen } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatCurrencyAmount, formatShortDate } from "@shared/utils/formatters";
import type { Expense, ExpenseStatus } from "../../types/accounting";

function getStatusColor(status: ExpenseStatus): string {
    switch (status) {
        case "completed":
            return "bg-green-100 text-green-700";
        case "pending":
            return "bg-yellow-100 text-yellow-700";
        case "cancelled":
            return "bg-red-100 text-red-700";
        default:
            return "bg-gray-100 text-gray-700";
    }
}

interface ExpenseRowProps {
    expense: Expense;
    onClick: () => void;
    onEdit: () => void;
    onDelete: () => void;
    onViewBook?: () => void;
}

export default function ExpenseRow({
    expense,
    onClick,
    onEdit,
    onDelete,
    onViewBook,
}: ExpenseRowProps) {
    const { t } = useTranslation();

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 hover:bg-white/40 transition-colors cursor-pointer"
            onClick={onClick}
        >
            <div className="flex items-start justify-between">
                <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                        <span className="text-lg">
                            {expense.category?.icon || "💰"}
                        </span>
                        <div>
                            <h4 className="font-semibold text-darkBrown">
                                {expense.title}
                            </h4>
                            <div className="flex items-center gap-2 mt-1">
                                <span
                                    className={`text-xs px-2 py-0.5 rounded ${getStatusColor(expense.status)}`}
                                >
                                    {t(
                                        `accounting.expense_list.status_${expense.status}`,
                                        expense.status,
                                    )}
                                </span>
                                {expense.is_recurring && (
                                    <span className="text-xs text-walnut/70">
                                        🔄{" "}
                                        {t(
                                            "accounting.expense_list.recurring",
                                            "Recurring",
                                        )}
                                    </span>
                                )}
                                {expense.has_reminder && (
                                    <span className="text-xs text-walnut/70">
                                        🔔{" "}
                                        {t(
                                            "accounting.expense_list.reminder",
                                            "Reminder",
                                        )}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-3 text-sm">
                        <div>
                            <p className="text-walnut/80">
                                {t("accounting.expense_list.amount", "Amount")}
                            </p>
                            <p className="font-semibold text-darkBrown">
                                {formatCurrencyAmount(
                                    expense.amount,
                                    expense.currency,
                                )}
                            </p>
                        </div>
                        <div>
                            <p className="text-walnut/80">
                                {t(
                                    "accounting.expense_list.category",
                                    "Category",
                                )}
                            </p>
                            <p className="text-darkBrown">
                                {expense.category?.name ||
                                    t(
                                        "accounting.dashboard.uncategorized",
                                        "Uncategorized",
                                    )}
                            </p>
                        </div>
                        <div>
                            <p className="text-walnut/80">
                                {t("accounting.expense_list.date", "Date")}
                            </p>
                            <p className="text-darkBrown">
                                {formatShortDate(
                                    expense.expense_date,
                                    t("locale", "id-ID"),
                                )}
                            </p>
                        </div>
                        <div>
                            <p className="text-walnut/80">
                                {t(
                                    "accounting.expense_list.payment",
                                    "Payment",
                                )}
                            </p>
                            <p className="text-darkBrown capitalize">
                                {expense.payment_method.replace("_", " ")}
                            </p>
                        </div>
                    </div>

                    {expense.description && (
                        <p className="text-sm text-walnut/80 mt-2 line-clamp-1">
                            {expense.description}
                        </p>
                    )}

                    {onViewBook && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                onViewBook();
                            }}
                            className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-walnut/10 hover:bg-walnut/20 rounded-lg transition-colors group"
                        >
                            <BookOpen className="w-4 h-4 text-walnut group-hover:scale-110 transition-transform" />
                            <span className="text-xs font-medium text-walnut">
                                {expense.book?.title
                                    ? t(
                                          "accounting.expense_list.view_book_title",
                                          "Lihat Buku: {{title}}",
                                          { title: expense.book.title },
                                      )
                                    : t(
                                          "accounting.expense_list.view_book",
                                          "Lihat Buku",
                                      )}
                            </span>
                        </button>
                    )}
                </div>

                <div className="flex items-center gap-2 ml-4">
                    {expense.receipt_data && (
                        <div
                            className="p-1.5 bg-walnut/10 rounded-lg"
                            title="Has receipt"
                        >
                            <Receipt className="w-4 h-4 text-walnut" />
                        </div>
                    )}
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            onEdit();
                        }}
                        className="p-1.5 hover:bg-walnut/10 rounded-lg transition-colors"
                        title="Edit"
                    >
                        <Edit className="w-4 h-4 text-walnut/70" />
                    </button>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            onDelete();
                        }}
                        className="p-1.5 hover:bg-red-50:bg-red-900 rounded-lg transition-colors"
                        title="Delete"
                    >
                        <Trash2 className="w-4 h-4 text-walnut/70" />
                    </button>
                </div>
            </div>
        </motion.div>
    );
}

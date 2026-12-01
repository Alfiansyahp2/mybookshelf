import { DollarSign } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { ExpenseCategory, PaymentMethod } from "../../types/accounting";
import {
    CURRENCY_OPTIONS,
    PAYMENT_METHODS,
    type ExpenseFormFieldsProps,
} from "./types";

interface ExpenseBookOption {
    id: string;
    title: string;
    author?: string;
}

interface ExpenseBasicFieldsProps extends ExpenseFormFieldsProps {
    categories: ExpenseCategory[];
    books: ExpenseBookOption[];
}

export default function ExpenseBasicFields({
    formData,
    setFormData,
    categories,
    books,
}: ExpenseBasicFieldsProps) {
    const { t } = useTranslation();

    return (
        <>
            {/* Title */}
            <div>
                <label className="block text-sm font-medium text-darkBrown mb-2">
                    {t("accounting.expense_modal.title", "Title *")}
                </label>
                <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) =>
                        setFormData({
                            ...formData,
                            title: e.target.value,
                        })
                    }
                    className="w-full px-4 py-2 border border-walnut/20 bg-white/50 rounded-xl focus:ring-2 focus:ring-walnut/30 focus:border-walnut focus:bg-white transition-all text-darkBrown"
                    placeholder={t(
                        "accounting.expense_modal.title_placeholder",
                        "e.g., 'The Great Gatsby - Paperback'",
                    )}
                />
            </div>

            {/* Amount & Currency */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-darkBrown mb-2">
                        {t("accounting.expense_modal.amount", "Amount *")}
                    </label>
                    <div className="relative">
                        <input
                            type="number"
                            required
                            min="0"
                            step="0.01"
                            value={formData.amount}
                            onChange={(e) =>
                                setFormData({
                                    ...formData,
                                    amount: parseFloat(e.target.value) || 0,
                                })
                            }
                            className="w-full px-4 py-2 pl-10 border border-walnut/20 bg-white/50 rounded-xl focus:ring-2 focus:ring-walnut/30 focus:border-walnut focus:bg-white transition-all text-darkBrown"
                            placeholder="0.00"
                        />
                        <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-medium text-darkBrown mb-2">
                        {t("accounting.expense_modal.currency", "Currency")}
                    </label>
                    <select
                        value={formData.currency}
                        onChange={(e) =>
                            setFormData({
                                ...formData,
                                currency: e.target.value,
                            })
                        }
                        className="w-full px-4 py-2 border border-walnut/20 bg-white/50 rounded-xl focus:ring-2 focus:ring-walnut/30 focus:border-walnut focus:bg-white transition-all text-darkBrown"
                    >
                        {CURRENCY_OPTIONS.map((currency) => (
                            <option key={currency.value} value={currency.value}>
                                {currency.label}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Category & Payment Method */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-darkBrown mb-2">
                        {t("accounting.expense_modal.category", "Category")}
                    </label>
                    <select
                        value={formData.category_id}
                        onChange={(e) =>
                            setFormData({
                                ...formData,
                                category_id: e.target.value,
                            })
                        }
                        className="w-full px-4 py-2 border border-walnut/20 bg-white/50 rounded-xl focus:ring-2 focus:ring-walnut/30 focus:border-walnut focus:bg-white transition-all text-darkBrown"
                    >
                        <option value="">
                            {t(
                                "accounting.expense_modal.select_category",
                                "Select category",
                            )}
                        </option>
                        {categories.map((category) => (
                            <option key={category.id} value={category.id}>
                                {category.icon} {category.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className="block text-sm font-medium text-darkBrown mb-2">
                        {t(
                            "accounting.expense_modal.payment_method",
                            "Payment Method",
                        )}
                    </label>
                    <select
                        value={formData.payment_method}
                        onChange={(e) =>
                            setFormData({
                                ...formData,
                                payment_method: e.target.value as PaymentMethod,
                            })
                        }
                        className="w-full px-4 py-2 border border-walnut/20 bg-white/50 rounded-xl focus:ring-2 focus:ring-walnut/30 focus:border-walnut focus:bg-white transition-all text-darkBrown"
                    >
                        {PAYMENT_METHODS.map((method) => (
                            <option key={method.value} value={method.value}>
                                {method.label}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Book & Date */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-darkBrown mb-2">
                        {t(
                            "accounting.expense_modal.related_book",
                            "Related Book (Optional)",
                        )}
                    </label>
                    <select
                        value={formData.book_id}
                        onChange={(e) =>
                            setFormData({
                                ...formData,
                                book_id: e.target.value,
                            })
                        }
                        className="w-full px-4 py-2 border border-walnut/20 bg-white/50 rounded-xl focus:ring-2 focus:ring-walnut/30 focus:border-walnut focus:bg-white transition-all text-darkBrown"
                    >
                        <option value="">
                            {t(
                                "accounting.expense_modal.select_book",
                                "Select book",
                            )}
                        </option>
                        {books.slice(0, 50).map((book) => (
                            <option key={book.id} value={book.id}>
                                {book.title} by {book.author}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className="block text-sm font-medium text-darkBrown mb-2">
                        {t(
                            "accounting.expense_modal.expense_date",
                            "Expense Date *",
                        )}
                    </label>
                    <input
                        type="date"
                        required
                        value={formData.expense_date}
                        onChange={(e) =>
                            setFormData({
                                ...formData,
                                expense_date: e.target.value,
                            })
                        }
                        className="w-full px-4 py-2 border border-walnut/20 bg-white/50 rounded-xl focus:ring-2 focus:ring-walnut/30 focus:border-walnut focus:bg-white transition-all text-darkBrown"
                    />
                </div>
            </div>
        </>
    );
}

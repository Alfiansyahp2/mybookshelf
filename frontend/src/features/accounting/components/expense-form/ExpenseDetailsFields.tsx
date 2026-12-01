import { Repeat, Bell } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { RecurringPeriod } from "../../types/accounting";
import type { ExpenseFormFieldsProps } from "./types";

export default function ExpenseDetailsFields({
    formData,
    setFormData,
}: ExpenseFormFieldsProps) {
    const { t } = useTranslation();

    return (
        <>
            {/* Description */}
            <div>
                <label className="block text-sm font-medium text-darkBrown mb-2">
                    {t("accounting.expense_modal.description", "Description")}
                </label>
                <textarea
                    value={formData.description}
                    onChange={(e) =>
                        setFormData({
                            ...formData,
                            description: e.target.value,
                        })
                    }
                    rows={3}
                    className="w-full px-4 py-2 border border-walnut/20 bg-white/50 rounded-xl focus:ring-2 focus:ring-walnut/30 focus:border-walnut focus:bg-white transition-all text-darkBrown"
                    placeholder={t(
                        "accounting.expense_modal.desc_placeholder",
                        "Add notes about this expense...",
                    )}
                />
            </div>

            {/* Vendor & Location */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-darkBrown mb-2">
                        {t("accounting.expense_modal.vendor", "Vendor")}
                    </label>
                    <input
                        type="text"
                        value={formData.vendor}
                        onChange={(e) =>
                            setFormData({
                                ...formData,
                                vendor: e.target.value,
                            })
                        }
                        className="w-full px-4 py-2 border border-walnut/20 bg-white/50 rounded-xl focus:ring-2 focus:ring-walnut/30 focus:border-walnut focus:bg-white transition-all text-darkBrown"
                        placeholder={t(
                            "accounting.expense_modal.vendor_placeholder",
                            "e.g., Amazon, Local Bookstore",
                        )}
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-darkBrown mb-2">
                        {t("accounting.expense_modal.location", "Location")}
                    </label>
                    <input
                        type="text"
                        value={formData.location}
                        onChange={(e) =>
                            setFormData({
                                ...formData,
                                location: e.target.value,
                            })
                        }
                        className="w-full px-4 py-2 border border-walnut/20 bg-white/50 rounded-xl focus:ring-2 focus:ring-walnut/30 focus:border-walnut focus:bg-white transition-all text-darkBrown"
                        placeholder={t(
                            "accounting.expense_modal.location_placeholder",
                            "e.g., Online, Jakarta",
                        )}
                    />
                </div>
            </div>

            {/* Recurring & Reminder */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center gap-4 p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                    <input
                        type="checkbox"
                        id="is_recurring"
                        checked={formData.is_recurring}
                        onChange={(e) =>
                            setFormData({
                                ...formData,
                                is_recurring: e.target.checked,
                            })
                        }
                        className="w-4 h-4 text-walnut rounded border-walnut/30 focus:ring-walnut/30"
                    />
                    <div className="flex-1">
                        <label
                            htmlFor="is_recurring"
                            className="flex items-center gap-2 text-sm font-medium text-darkBrown cursor-pointer"
                        >
                            <Repeat className="w-4 h-4" />
                            {t(
                                "accounting.expense_modal.recurring",
                                "Recurring Expense",
                            )}
                        </label>
                        {formData.is_recurring && (
                            <select
                                value={formData.recurring_period}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        recurring_period: e.target
                                            .value as RecurringPeriod,
                                    })
                                }
                                className="mt-2 w-full px-3 py-1 text-sm border border-walnut/20 bg-white/50 rounded-lg focus:ring-2 focus:ring-walnut/30 focus:border-walnut focus:bg-white transition-all text-darkBrown"
                            >
                                <option value="daily">
                                    {t(
                                        "accounting.expense_modal.daily",
                                        "Daily",
                                    )}
                                </option>
                                <option value="weekly">
                                    {t(
                                        "accounting.expense_modal.weekly",
                                        "Weekly",
                                    )}
                                </option>
                                <option value="monthly">
                                    {t(
                                        "accounting.expense_modal.monthly",
                                        "Monthly",
                                    )}
                                </option>
                                <option value="yearly">
                                    {t(
                                        "accounting.expense_modal.yearly",
                                        "Yearly",
                                    )}
                                </option>
                            </select>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-4 p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                    <input
                        type="checkbox"
                        id="has_reminder"
                        checked={formData.has_reminder}
                        onChange={(e) =>
                            setFormData({
                                ...formData,
                                has_reminder: e.target.checked,
                            })
                        }
                        className="w-4 h-4 text-walnut rounded border-walnut/30 focus:ring-walnut/30"
                    />
                    <div className="flex-1">
                        <label
                            htmlFor="has_reminder"
                            className="flex items-center gap-2 text-sm font-medium text-darkBrown cursor-pointer"
                        >
                            <Bell className="w-4 h-4" />
                            {t(
                                "accounting.expense_modal.payment_reminder",
                                "Payment Reminder",
                            )}
                        </label>
                        {formData.has_reminder && (
                            <input
                                type="date"
                                value={formData.reminder_date}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        reminder_date: e.target.value,
                                    })
                                }
                                className="mt-2 w-full px-3 py-1 text-sm border border-walnut/20 bg-white/50 rounded-lg focus:ring-2 focus:ring-walnut/30 focus:border-walnut focus:bg-white transition-all text-darkBrown"
                            />
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

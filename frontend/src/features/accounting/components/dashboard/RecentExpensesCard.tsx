import { motion } from "framer-motion";
import { BarChart3 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatCurrencyAmount, formatShortDate } from "@shared/utils/formatters";
import type { Expense } from "../../types/accounting";

interface RecentExpensesCardProps {
    expenses: Expense[];
}

export default function RecentExpensesCard({
    expenses,
}: RecentExpensesCardProps) {
    const { t } = useTranslation();

    return (
        <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            style={{
                background: "white",
                borderRadius: 16,
                border: "1px solid rgba(139,99,56,0.1)",
                boxShadow: "0 2px 12px -4px rgba(122,92,66,0.06)",
                overflow: "hidden",
            }}
        >
            <div
                style={{
                    padding: "20px 24px",
                    borderBottom: "1px solid rgba(139,99,56,0.1)",
                }}
            >
                <h3
                    style={{
                        fontSize: 16,
                        fontWeight: 700,
                        color: "#4A3B2F",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        margin: 0,
                    }}
                >
                    <BarChart3 size={18} color="#7A5C42" />
                    {t(
                        "accounting.dashboard.recent_expenses",
                        "Recent Expenses",
                    )}
                </h3>
            </div>
            <div className="p-6">
                {expenses.length === 0 ? (
                    <p className="text-center text-walnut/80 py-8">
                        {t(
                            "accounting.dashboard.no_recent_expenses",
                            "No recent expenses",
                        )}
                    </p>
                ) : (
                    <div className="space-y-3">
                        {expenses.slice(0, 5).map((expense) => (
                            <div
                                key={expense.id}
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    padding: "12px 16px",
                                    background: "#F8F5F0",
                                    borderRadius: 12,
                                    border: "1px solid rgba(139,99,56,0.05)",
                                }}
                            >
                                <div className="flex-1">
                                    <p
                                        style={{
                                            margin: "0 0 2px",
                                            fontSize: 13,
                                            fontWeight: 700,
                                            color: "#4A3B2F",
                                        }}
                                    >
                                        {expense.title}
                                    </p>
                                    <p
                                        style={{
                                            margin: 0,
                                            fontSize: 11,
                                            color: "rgba(122,92,66,0.8)",
                                        }}
                                    >
                                        {expense.category?.name ||
                                            t(
                                                "accounting.dashboard.uncategorized",
                                                "Uncategorized",
                                            )}{" "}
                                        •{" "}
                                        {formatShortDate(
                                            expense.expense_date,
                                            t("locale", "id-ID"),
                                        )}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <p
                                        style={{
                                            margin: "0 0 2px",
                                            fontSize: 14,
                                            fontWeight: 800,
                                            color: "#4A3B2F",
                                        }}
                                    >
                                        {formatCurrencyAmount(
                                            expense.amount,
                                            expense.currency,
                                        )}
                                    </p>
                                    <p
                                        style={{
                                            margin: 0,
                                            fontSize: 10,
                                            color: "rgba(122,92,66,0.6)",
                                            fontWeight: 600,
                                        }}
                                    >
                                        {expense.currency}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </motion.div>
    );
}

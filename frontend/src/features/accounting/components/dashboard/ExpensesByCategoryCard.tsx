import { motion } from "framer-motion";
import { PieChart } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatIdr } from "@shared/utils/formatters";
import type { ExpenseByCategory } from "../../types/accounting";

interface ExpensesByCategoryCardProps {
    categories: ExpenseByCategory[];
}

interface CategoryBarProps {
    category: ExpenseByCategory;
    index: number;
    maxAmount: number;
}

function CategoryBar({ category, index, maxAmount }: CategoryBarProps) {
    const { t } = useTranslation();
    const percentage =
        maxAmount > 0 ? (category.total_amount / maxAmount) * 100 : 0;

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between text-sm leading-relaxed">
                <div className="flex items-center gap-2">
                    <span className="text-lg">📊</span>
                    <span className="font-medium text-darkBrown leading-relaxed">
                        {category.category_name}
                    </span>
                </div>
                <div className="text-right">
                    <p className="font-semibold text-darkBrown leading-relaxed">
                        {formatIdr(category.total_amount)}
                    </p>
                    <p className="text-xs text-walnut/70 leading-relaxed">
                        {category.expense_count}{" "}
                        {t("accounting.dashboard.expenses_count", "expenses")}
                    </p>
                </div>
            </div>
            <div className="relative">
                <div className="w-full bg-beige animate-pulse rounded-full h-2.5">
                    <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${percentage}%` }}
                        transition={{ delay: index * 0.1 }}
                        className="h-2.5 rounded-full"
                        style={{ backgroundColor: category.category_color }}
                    />
                </div>
            </div>
        </div>
    );
}

export default function ExpensesByCategoryCard({
    categories,
}: ExpensesByCategoryCardProps) {
    const { t } = useTranslation();
    const maxAmount =
        categories.length > 0
            ? Math.max(...categories.map((c) => c.total_amount))
            : 0;

    return (
        <motion.div
            initial={{ opacity: 0, x: -20 }}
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
                    <PieChart size={18} color="#7A5C42" />
                    {t(
                        "accounting.dashboard.expenses_by_category",
                        "Expenses by Category",
                    )}
                </h3>
            </div>
            <div className="p-6">
                {categories.length === 0 ? (
                    <p className="text-center text-walnut/80 py-8">
                        {t(
                            "accounting.dashboard.no_expense_data",
                            "No expense data available",
                        )}
                    </p>
                ) : (
                    <div className="space-y-4">
                        {categories.map((category, index) => (
                            <CategoryBar
                                key={category.category_id || index}
                                category={category}
                                index={index}
                                maxAmount={maxAmount}
                            />
                        ))}
                    </div>
                )}
            </div>
        </motion.div>
    );
}

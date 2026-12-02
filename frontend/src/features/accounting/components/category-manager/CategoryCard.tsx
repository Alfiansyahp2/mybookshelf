import { motion } from "framer-motion";
import { Edit, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatIdr } from "@shared/utils/formatters";
import type { ExpenseCategory } from "../../types/accounting";

interface CategoryCardProps {
    category: ExpenseCategory;
    onEdit: () => void;
    onDelete: () => void;
}

export default function CategoryCard({
    category,
    onEdit,
    onDelete,
}: CategoryCardProps) {
    const { t } = useTranslation();

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-beige rounded-lg p-4 hover:shadow-md transition-shadow"
        >
            <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                    <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center text-2xl"
                        style={{ backgroundColor: category.color + "20" }}
                    >
                        {category.icon || "📁"}
                    </div>
                    <div>
                        <h4 className="font-semibold text-darkBrown">
                            {category.name}
                        </h4>
                        {category.is_default && (
                            <span className="text-xs text-walnut/80">
                                {t(
                                    "accounting.category_manager.default",
                                    "Default",
                                )}
                            </span>
                        )}
                    </div>
                </div>
                <div className="flex items-center gap-1">
                    {!category.is_default && (
                        <>
                            <button
                                onClick={onEdit}
                                className="p-1.5 hover:bg-beige rounded-lg transition-colors"
                            >
                                <Edit className="w-4 h-4 text-walnut/70" />
                            </button>
                            <button
                                onClick={onDelete}
                                className="p-1.5 hover:bg-red-50 rounded-lg transition-colors"
                            >
                                <Trash2 className="w-4 h-4 text-red-400" />
                            </button>
                        </>
                    )}
                </div>
            </div>

            {category.description && (
                <p className="text-sm text-walnut/70 mb-3 line-clamp-2">
                    {category.description}
                </p>
            )}

            {category.monthly_budget && (
                <div className="flex items-center justify-between text-sm">
                    <span className="text-walnut/80">
                        {t(
                            "accounting.category_manager.monthly_budget",
                            "Monthly Budget",
                        )}
                    </span>
                    <span className="font-semibold text-darkBrown">
                        {formatIdr(category.monthly_budget)}
                    </span>
                </div>
            )}

            {category.total_expenses !== undefined && (
                <div className="mt-3 pt-3 border-t border-beige">
                    <div className="flex items-center justify-between text-sm mb-2">
                        <span className="text-walnut/80">
                            {t(
                                "accounting.category_manager.total_spent",
                                "Total Spent",
                            )}
                        </span>
                        <span className="font-semibold text-darkBrown">
                            {formatIdr(category.total_expenses)}
                        </span>
                    </div>
                    {category.monthly_budget && (
                        <div className="w-full bg-beige rounded-full h-2">
                            <div
                                className={`h-2 rounded-full ${
                                    (category.budget_usage_percentage || 0) > 80
                                        ? "bg-red-500"
                                        : "bg-green-500"
                                }`}
                                style={{
                                    width: `${Math.min(category.budget_usage_percentage || 0, 100)}%`,
                                }}
                            />
                        </div>
                    )}
                </div>
            )}
        </motion.div>
    );
}

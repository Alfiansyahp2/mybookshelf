import { motion } from "framer-motion";
import { Wallet } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { BudgetSummary } from "../../types/accounting";

interface BudgetOverviewCardProps {
    budgetData?: BudgetSummary;
}

export default function BudgetOverviewCard({
    budgetData,
}: BudgetOverviewCardProps) {
    const { t } = useTranslation();

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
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
                    <Wallet size={18} color="#7A5C42" />
                    {t(
                        "accounting.dashboard.budget_overview",
                        "Budget Overview",
                    )}
                </h3>
            </div>
            <div className="p-6">
                <div className="grid grid-cols-3 gap-2 sm:gap-6">
                    <div className="text-center">
                        <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full mb-3">
                            <span className="text-2xl font-bold text-walnut">
                                {budgetData?.healthy_count || 0}
                            </span>
                        </div>
                        <p className="text-sm text-walnut leading-relaxed">
                            {t("accounting.dashboard.on_track", "On Track")}
                        </p>
                    </div>
                    <div className="text-center">
                        <div className="inline-flex items-center justify-center w-16 h-16 bg-yellow-100 dark:bg-yellow-900/30 rounded-full mb-3">
                            <span className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                                {budgetData?.warning_count || 0}
                            </span>
                        </div>
                        <p className="text-sm text-walnut leading-relaxed">
                            {t("accounting.dashboard.warning", "Warning")}
                        </p>
                    </div>
                    <div className="text-center">
                        <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full mb-3">
                            <span className="text-2xl font-bold text-red-600 dark:text-red-400">
                                {budgetData?.exceeded_count || 0}
                            </span>
                        </div>
                        <p className="text-sm text-walnut leading-relaxed">
                            {t("accounting.dashboard.exceeded", "Exceeded")}
                        </p>
                    </div>
                </div>

                <div className="mt-6 pt-6 border-t dark:border-gray-700">
                    <div className="flex items-center justify-between text-sm mb-2">
                        <span className="text-walnut leading-relaxed">
                            {t(
                                "accounting.dashboard.total_budget_allocation",
                                "Total Budget Allocation",
                            )}
                        </span>
                        <span className="font-semibold text-darkBrown">
                            Rp{" "}
                            {(budgetData?.total_budget || 0).toLocaleString()}
                        </span>
                    </div>
                    <div className="flex items-center justify-between text-sm mb-2">
                        <span className="text-walnut leading-relaxed">
                            {t(
                                "accounting.dashboard.total_spent",
                                "Total Spent",
                            )}
                        </span>
                        <span className="font-semibold text-darkBrown">
                            Rp{" "}
                            {(budgetData?.total_spent || 0).toLocaleString()}
                        </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                        <span className="text-walnut leading-relaxed">
                            {t(
                                "accounting.dashboard.overall_usage",
                                "Overall Usage",
                            )}
                        </span>
                        <span
                            className={`font-semibold leading-relaxed ${
                                (budgetData?.overall_usage_percentage || 0) > 80
                                    ? "text-red-600"
                                    : "text-green-600"
                            }`}
                        >
                            {budgetData?.overall_usage_percentage?.toFixed(1)}%
                        </span>
                    </div>
                </div>
            </div>
        </motion.div>
    );
}

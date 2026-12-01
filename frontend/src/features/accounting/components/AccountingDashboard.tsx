import { motion } from "framer-motion";
import { Wallet, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import BookLoader from "@shared/components/ui/BookLoader";
import { useAccountingOverview } from "../hooks/useAccountingReports";
import type { Expense } from "../types/accounting";
import PurchaseHistoryChart from "./MonthlyExpensesChart";
import AccountingStatCards from "./dashboard/AccountingStatCards";
import BudgetAlertBanner from "./dashboard/BudgetAlertBanner";
import ExpensesByCategoryCard from "./dashboard/ExpensesByCategoryCard";
import RecentExpensesCard from "./dashboard/RecentExpensesCard";
import BudgetOverviewCard from "./dashboard/BudgetOverviewCard";

interface AccountingDashboardProps {
    period?: "today" | "week" | "month" | "year" | "all";
    onCreateExpense?: () => void;
    onCreateBudget?: () => void;
}

export default function AccountingDashboard({
    period = "month",
    onCreateExpense,
    onCreateBudget,
}: AccountingDashboardProps) {
    const { t } = useTranslation();
    const { data: overview, isLoading } = useAccountingOverview({ period });
    const { data: monthOverview } = useAccountingOverview({ period: "month" });

    if (isLoading) {
        return (
            <BookLoader
                label={t(
                    "accounting.loading_dashboard",
                    "Menyiapkan ringkasan keuangan...",
                )}
            />
        );
    }

    const budgetData = overview?.budget;
    const categoriesData = overview?.expenses_by_category || [];
    const recentExpenses: Expense[] =
        monthOverview?.recent_expenses || overview?.recent_expenses || [];

    return (
        <div className="space-y-6">
            {/* Quick Actions */}
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-3xl font-bold font-serif text-darkBrown tracking-wide">
                    {t("accounting.dashboard.overview", "Accounting Overview")}
                </h2>
                <div className="flex items-center gap-3">
                    {onCreateBudget && (
                        <button
                            onClick={onCreateBudget}
                            className="flex items-center gap-2 px-5 py-2.5 bg-gold text-darkBrown rounded-lg hover:bg-gold/80 transition-colors text-sm font-medium"
                        >
                            <Wallet className="w-4 h-4" />
                            {t("accounting.dashboard.new_budget", "New Budget")}
                        </button>
                    )}
                    {onCreateExpense && (
                        <button
                            onClick={onCreateExpense}
                            className="flex items-center gap-2 px-5 py-2.5 bg-walnut text-cream rounded-lg hover:bg-darkBrown shadow-sm transition-colors text-sm font-medium"
                        >
                            <Plus className="w-4 h-4" />
                            {t(
                                "accounting.dashboard.add_expense",
                                "Add Expense",
                            )}
                        </button>
                    )}
                </div>
            </div>

            <AccountingStatCards overview={overview} />

            <BudgetAlertBanner budgetData={budgetData} />

            {/* Monthly Purchase History Chart */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="mb-6"
            >
                <PurchaseHistoryChart months={12} />
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ExpensesByCategoryCard categories={categoriesData} />
                <RecentExpensesCard expenses={recentExpenses} />
            </div>

            <BudgetOverviewCard budgetData={budgetData} />
        </div>
    );
}

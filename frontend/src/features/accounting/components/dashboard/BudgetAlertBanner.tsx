import { motion } from "framer-motion";
import { AlertCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { BudgetSummary } from "../../types/accounting";

interface BudgetAlertBannerProps {
    budgetData?: BudgetSummary;
}

export default function BudgetAlertBanner({
    budgetData,
}: BudgetAlertBannerProps) {
    const { t } = useTranslation();

    if (
        !budgetData ||
        (budgetData.exceeded_count <= 0 && budgetData.warning_count <= 0)
    ) {
        return null;
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            style={{
                background: "#fef2f2",
                borderRadius: 16,
                border: "1px solid rgba(239, 68, 68, 0.2)",
                padding: "16px",
                boxShadow: "0 2px 12px -4px rgba(239, 68, 68, 0.1)",
            }}
            className="mb-6 flex items-center gap-3"
        >
            <div
                style={{
                    padding: "8px",
                    background: "rgba(239, 68, 68, 0.1)",
                    borderRadius: "50%",
                }}
            >
                <AlertCircle size={20} color="#ef4444" />
            </div>
            <div>
                <p
                    style={{
                        fontSize: 14,
                        fontWeight: 700,
                        color: "#991b1b",
                        margin: "0 0 2px",
                    }}
                >
                    {t(
                        "accounting.dashboard.budget_alerts_active",
                        "Budget Alerts Active",
                    )}
                </p>
                <p
                    style={{
                        fontSize: 12,
                        color: "#b91c1c",
                        margin: 0,
                    }}
                >
                    {t(
                        "accounting.dashboard.budget_alerts_desc",
                        "{{exceeded}} exceeded, {{warning}} at warning level",
                        {
                            exceeded: budgetData.exceeded_count,
                            warning: budgetData.warning_count,
                        },
                    )}
                </p>
            </div>
        </motion.div>
    );
}

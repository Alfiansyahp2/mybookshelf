import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { DollarSign, TrendingUp, Calendar, Wallet } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatIdr } from "@shared/utils/formatters";
import type { AccountingOverview } from "../../types/accounting";

interface AccountingStatCardsProps {
    overview?: AccountingOverview;
}

interface StatCardProps {
    icon: ReactNode;
    iconBg: string;
    label: string;
    value: string | number;
    valueColor?: string;
    subtitle: string;
    delay?: number;
}

function StatCard({
    icon,
    iconBg,
    label,
    value,
    valueColor = "#4A3B2F",
    subtitle,
    delay = 0,
}: StatCardProps) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={delay ? { delay } : undefined}
            style={{
                background: "white",
                borderRadius: 16,
                border: "1px solid rgba(139,99,56,0.1)",
                padding: "16px 14px",
                boxShadow: "0 2px 12px -4px rgba(122,92,66,0.06)",
            }}
        >
            <div
                style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    marginBottom: 10,
                }}
            >
                <div
                    style={{
                        width: 36,
                        height: 36,
                        borderRadius: 10,
                        background: iconBg,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                    }}
                >
                    {icon}
                </div>
                <span
                    style={{
                        fontSize: 11,
                        color: "#7A5C42",
                        fontWeight: 500,
                        lineHeight: 1.3,
                    }}
                >
                    {label}
                </span>
            </div>
            <div
                style={{
                    fontSize: 28,
                    fontWeight: 800,
                    color: valueColor,
                    lineHeight: 1,
                    marginBottom: 3,
                    wordBreak: "break-all",
                }}
            >
                {value}
            </div>
            <div style={{ fontSize: 10, color: "rgba(122,92,66,0.5)" }}>
                {subtitle}
            </div>
        </motion.div>
    );
}

export default function AccountingStatCards({
    overview,
}: AccountingStatCardsProps) {
    const { t } = useTranslation();
    const summary = overview?.summary;
    const budgetData = overview?.budget;
    const momChange = summary?.month_over_month_change || 0;
    const isPositiveChange = momChange >= 0;

    return (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
            <StatCard
                icon={<DollarSign size={18} color="#f59e0b" />}
                iconBg="#fef3c7"
                label={t(
                    "accounting.dashboard.total_expenses",
                    "Total Expenses",
                )}
                value={summary?.formatted_total || formatIdr(0)}
                subtitle={
                    overview?.period?.period_type === "month"
                        ? t("accounting.dashboard.this_month", "This month")
                        : t(
                              "accounting.dashboard.selected_period",
                              "Selected period",
                          )
                }
            />

            <StatCard
                delay={0.1}
                icon={<Calendar size={18} color="#ef4444" />}
                iconBg="#fee2e2"
                label={t("accounting.dashboard.pending", "Pending")}
                value={summary?.pending_expenses || 0}
                subtitle={t(
                    "accounting.dashboard.unpaid_expenses",
                    "Unpaid expenses",
                )}
            />

            <StatCard
                delay={0.2}
                icon={
                    <TrendingUp
                        size={18}
                        color={isPositiveChange ? "#10b981" : "#ef4444"}
                    />
                }
                iconBg={isPositiveChange ? "#d1fae5" : "#fee2e2"}
                label={t(
                    "accounting.dashboard.vs_last_month",
                    "vs Last Month",
                )}
                value={`${isPositiveChange ? "+" : ""}${summary?.month_over_month_change?.toFixed(1)}%`}
                valueColor={isPositiveChange ? "#10b981" : "#ef4444"}
                subtitle={t("accounting.dashboard.change", "Change")}
            />

            <StatCard
                delay={0.3}
                icon={<Wallet size={18} color="#8b5cf6" />}
                iconBg="#ede9fe"
                label={t(
                    "accounting.dashboard.budget_status",
                    "Budget Status",
                )}
                value={`${budgetData?.healthy_count || 0}/${budgetData?.active_budgets_count || 0}`}
                subtitle={t(
                    "accounting.dashboard.healthy_budgets",
                    "Healthy budgets",
                )}
            />
        </div>
    );
}

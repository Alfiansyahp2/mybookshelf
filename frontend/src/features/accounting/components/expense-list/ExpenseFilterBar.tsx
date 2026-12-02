import { Filter, Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import type {
    ExpenseCategory,
    ExpenseFilters,
    ExpenseStatus,
} from "../../types/accounting";

interface ExpenseFilterBarProps {
    searchTerm: string;
    onSearchChange: (value: string) => void;
    showFilters: boolean;
    onToggleFilters: () => void;
    filters: ExpenseFilters;
    onFilterChange: <K extends keyof ExpenseFilters>(
        key: K,
        value: ExpenseFilters[K],
    ) => void;
    categories: ExpenseCategory[];
}

export default function ExpenseFilterBar({
    searchTerm,
    onSearchChange,
    showFilters,
    onToggleFilters,
    filters,
    onFilterChange,
    categories,
}: ExpenseFilterBarProps) {
    const { t } = useTranslation();

    return (
        <>
            {/* Header */}
            <div className="p-6 border-b border-walnut/10">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-darkBrown">
                        {t("accounting.expense_list.expenses", "Expenses")}
                    </h3>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={onToggleFilters}
                            className={`p-2 rounded-lg transition-colors ${
                                showFilters
                                    ? "bg-walnut/20 text-darkBrown"
                                    : "hover:bg-walnut/10 text-walnut"
                            }`}
                        >
                            <Filter className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Search */}
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                        type="text"
                        placeholder={t(
                            "accounting.expense_list.search_placeholder",
                            "Search expenses...",
                        )}
                        value={searchTerm}
                        onChange={(e) => onSearchChange(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border border-walnut/20 bg-white/50 rounded-xl focus:ring-2 focus:ring-walnut/30 focus:border-walnut focus:bg-white transition-all text-darkBrown"
                    />
                </div>
            </div>

            {/* Filters */}
            {showFilters && (
                <div className="p-6 border-b border-walnut/10 bg-cream/50">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        {/* Category Filter */}
                        <div>
                            <label className="block text-sm font-medium text-darkBrown mb-2">
                                {t(
                                    "accounting.expense_list.category",
                                    "Category",
                                )}
                            </label>
                            <select
                                value={filters.category_id || ""}
                                onChange={(e) =>
                                    onFilterChange(
                                        "category_id",
                                        e.target.value || undefined,
                                    )
                                }
                                className="w-full px-3 py-2 border border-walnut/20 bg-white/50 rounded-lg focus:ring-2 focus:ring-walnut/30 focus:border-walnut focus:bg-white transition-all text-darkBrown text-sm"
                            >
                                <option value="">
                                    {t(
                                        "accounting.expense_list.all_categories",
                                        "All Categories",
                                    )}
                                </option>
                                {categories.map((category) => (
                                    <option
                                        key={category.id}
                                        value={category.id}
                                    >
                                        {category.icon} {category.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Status Filter */}
                        <div>
                            <label className="block text-sm font-medium text-darkBrown mb-2">
                                {t("accounting.expense_list.status", "Status")}
                            </label>
                            <select
                                value={filters.status || ""}
                                onChange={(e) =>
                                    onFilterChange(
                                        "status",
                                        e.target.value as ExpenseStatus,
                                    )
                                }
                                className="w-full px-3 py-2 border border-walnut/20 bg-white/50 rounded-lg focus:ring-2 focus:ring-walnut/30 focus:border-walnut focus:bg-white transition-all text-darkBrown text-sm"
                            >
                                <option value="">
                                    {t(
                                        "accounting.expense_list.all_status",
                                        "All Status",
                                    )}
                                </option>
                                <option value="completed">
                                    {t(
                                        "accounting.expense_list.status_completed",
                                        "Completed",
                                    )}
                                </option>
                                <option value="pending">
                                    {t(
                                        "accounting.expense_list.status_pending",
                                        "Pending",
                                    )}
                                </option>
                                <option value="cancelled">
                                    {t(
                                        "accounting.expense_list.status_cancelled",
                                        "Cancelled",
                                    )}
                                </option>
                            </select>
                        </div>

                        {/* Date Range */}
                        <div>
                            <label className="block text-sm font-medium text-darkBrown mb-2">
                                {t(
                                    "accounting.expense_list.from_date",
                                    "From Date",
                                )}
                            </label>
                            <input
                                type="date"
                                value={filters.start_date || ""}
                                onChange={(e) =>
                                    onFilterChange("start_date", e.target.value)
                                }
                                className="w-full px-3 py-2 border border-walnut/20 bg-white/50 rounded-lg focus:ring-2 focus:ring-walnut/30 focus:border-walnut focus:bg-white transition-all text-darkBrown text-sm"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-darkBrown mb-2">
                                {t(
                                    "accounting.expense_list.to_date",
                                    "To Date",
                                )}
                            </label>
                            <input
                                type="date"
                                value={filters.end_date || ""}
                                onChange={(e) =>
                                    onFilterChange("end_date", e.target.value)
                                }
                                className="w-full px-3 py-2 border border-walnut/20 bg-white/50 rounded-lg focus:ring-2 focus:ring-walnut/30 focus:border-walnut focus:bg-white transition-all text-darkBrown text-sm"
                            />
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Receipt } from "lucide-react";
import { useTranslation } from "react-i18next";
import { devError } from "@shared/lib/logger";
import BookLoader from "@shared/components/ui/BookLoader";
import { useNotifications } from "@shared/store/useNotificationStore";
import { useExpenses, useDeleteExpense } from "../hooks/useExpenses";
import { useExpenseCategories } from "../hooks/useExpenseCategories";
import type { Expense, ExpenseFilters } from "../types/accounting";
import ExpenseFilterBar from "./expense-list/ExpenseFilterBar";
import ExpenseRow from "./expense-list/ExpenseRow";
import ExpensePagination from "./expense-list/ExpensePagination";
import DeleteExpenseModal from "./expense-list/DeleteExpenseModal";

interface ExpenseListProps {
    userId?: string;
    onExpenseClick?: (expense: Expense) => void;
    onEditExpense?: (expense: Expense) => void;
}

export default function ExpenseList({
    onExpenseClick,
    onEditExpense,
}: ExpenseListProps) {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [filters, setFilters] = useState<ExpenseFilters>({
        per_page: 20,
        sort_by: "expense_date",
        sort_order: "desc",
    });
    const [searchTerm, setSearchTerm] = useState("");
    const [showFilters, setShowFilters] = useState(false);
    const [expenseToDelete, setExpenseToDelete] = useState<string | null>(null);

    const { data: expensesData, isLoading } = useExpenses(filters);
    const deleteExpense = useDeleteExpense();
    const { data: categories = [] } = useExpenseCategories();

    const expenses = Array.isArray(expensesData?.data) ? expensesData.data : [];

    const handleFilterChange = <K extends keyof ExpenseFilters>(
        key: K,
        value: ExpenseFilters[K],
    ) => {
        setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
    };

    const handlePageChange = (page: number) => {
        setFilters((prev) => ({ ...prev, page }));
    };

    const confirmDelete = async () => {
        if (!expenseToDelete) return;
        try {
            await deleteExpense.mutateAsync(expenseToDelete);
            setExpenseToDelete(null);
        } catch (error) {
            devError("Error deleting expense:", error);
            const message =
                error instanceof Error ? error.message : String(error);
            useNotifications.getState().addNotification({
                title: t("common.error", "Gagal"),
                message: t(
                    "accounting.expense_list.delete_error",
                    "Gagal menghapus pengeluaran: {{message}}",
                    { message },
                ),
                type: "warning",
            });
        } finally {
            setExpenseToDelete(null);
        }
    };

    const handleViewBook = (bookId: string) => {
        navigate(`/library?book_id=${bookId}`);
    };

    return (
        <div className="bg-cream border border-beige rounded-lg shadow-sm">
            <ExpenseFilterBar
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                showFilters={showFilters}
                onToggleFilters={() => setShowFilters((prev) => !prev)}
                filters={filters}
                onFilterChange={handleFilterChange}
                categories={categories}
            />

            {/* Expense List */}
            <div className="divide-y divide-walnut/10">
                {isLoading ? (
                    <BookLoader
                        size="sm"
                        className="py-12"
                        label={t(
                            "accounting.loading_expenses",
                            "Memuat daftar pengeluaran...",
                        )}
                    />
                ) : expenses.length === 0 ? (
                    <div className="p-12 text-center">
                        <Receipt className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                        <p className="text-walnut/80">
                            {t(
                                "accounting.expense_list.no_expenses",
                                "No expenses found",
                            )}
                        </p>
                        <p className="text-sm text-walnut/60 mt-2">
                            {searchTerm || filters.category_id
                                ? t(
                                      "accounting.expense_list.adjust_filters",
                                      "Try adjusting your filters",
                                  )
                                : t(
                                      "accounting.expense_list.add_first",
                                      "Add your first expense to get started",
                                  )}
                        </p>
                    </div>
                ) : (
                    expenses.map((expense: Expense) => (
                        <ExpenseRow
                            key={expense.id}
                            expense={expense}
                            onClick={() => onExpenseClick?.(expense)}
                            onEdit={() => onEditExpense?.(expense)}
                            onDelete={() => setExpenseToDelete(expense.id)}
                            onViewBook={
                                expense.book_id
                                    ? () => handleViewBook(expense.book_id!)
                                    : undefined
                            }
                        />
                    ))
                )}
            </div>

            {expensesData && (
                <ExpensePagination
                    currentPage={expensesData.current_page}
                    lastPage={expensesData.last_page}
                    onPageChange={handlePageChange}
                />
            )}

            <DeleteExpenseModal
                isOpen={!!expenseToDelete}
                isDeleting={deleteExpense.isPending}
                onClose={() => setExpenseToDelete(null)}
                onConfirm={confirmDelete}
            />
        </div>
    );
}

import { useTranslation } from "react-i18next";

interface ExpensePaginationProps {
    currentPage: number;
    lastPage: number;
    onPageChange: (page: number) => void;
}

export default function ExpensePagination({
    currentPage,
    lastPage,
    onPageChange,
}: ExpensePaginationProps) {
    const { t } = useTranslation();

    if (lastPage <= 1) return null;

    return (
        <div className="p-4 border-t border-walnut/10 flex items-center justify-between">
            <p className="text-sm text-walnut">
                {t(
                    "accounting.expense_list.page",
                    "Page {{current}} of {{last}}",
                    {
                        current: currentPage,
                        last: lastPage,
                    },
                )}
            </p>
            <div className="flex items-center gap-2">
                <button
                    onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-1 border border-walnut/20 rounded-lg hover:bg-walnut/10 text-darkBrown disabled:opacity-50 transition-colors text-sm"
                >
                    {t("accounting.expense_list.previous", "Previous")}
                </button>
                <button
                    onClick={() =>
                        onPageChange(Math.min(lastPage, currentPage + 1))
                    }
                    disabled={currentPage === lastPage}
                    className="px-3 py-1 border border-walnut/20 rounded-lg hover:bg-walnut/10 text-darkBrown disabled:opacity-50 transition-colors text-sm"
                >
                    {t("accounting.expense_list.next", "Next")}
                </button>
            </div>
        </div>
    );
}

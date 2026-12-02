import { useTranslation } from "react-i18next";
import Pagination from "@shared/components/ui/Pagination";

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
        <div className="p-4 border-t border-walnut/10 flex flex-col sm:flex-row items-center justify-between gap-3">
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
            <Pagination
                currentPage={currentPage}
                totalPages={lastPage}
                onPageChange={onPageChange}
            />
        </div>
    );
}

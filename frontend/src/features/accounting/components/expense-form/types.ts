import type { Dispatch, SetStateAction } from "react";
import { CreditCard, Wallet } from "lucide-react";
import type { ExpenseFormData } from "../../types/accounting";

export const PAYMENT_METHODS = [
    { value: "cash", label: "Cash", icon: Wallet },
    { value: "transfer", label: "Transfer", icon: CreditCard },
    { value: "e-wallet", label: "E-Wallet", icon: Wallet },
    { value: "credit_card", label: "Credit Card", icon: CreditCard },
] as const;

export const CURRENCY_OPTIONS = [
    { value: "IDR", label: "IDR - Indonesian Rupiah" },
    { value: "USD", label: "USD - US Dollar" },
    { value: "EUR", label: "EUR - Euro" },
    { value: "GBP", label: "GBP - British Pound" },
    { value: "JPY", label: "JPY - Japanese Yen" },
    { value: "SGD", label: "SGD - Singapore Dollar" },
] as const;

export function createDefaultExpenseFormData(): ExpenseFormData {
    return {
        title: "",
        description: "",
        amount: 0,
        currency: "IDR",
        category_id: "",
        payment_method: "cash",
        expense_date: new Date().toISOString().split("T")[0],
        is_recurring: false,
        recurring_period: "monthly",
        book_id: "",
        vendor: "",
        location: "",
        has_reminder: false,
        reminder_date: "",
        status: "completed",
    };
}

export interface ExpenseFormFieldsProps {
    formData: ExpenseFormData;
    setFormData: Dispatch<SetStateAction<ExpenseFormData>>;
}

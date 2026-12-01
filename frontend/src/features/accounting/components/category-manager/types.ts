export interface CategoryFormData {
    name: string;
    description: string;
    color: string;
    icon: string;
    monthly_budget: number;
}

export const DEFAULT_CATEGORY_FORM_DATA: CategoryFormData = {
    name: "",
    description: "",
    color: "#3B82F6",
    icon: "📁",
    monthly_budget: 0,
};

export const CATEGORY_COLORS = [
    "#3B82F6",
    "#EF4444",
    "#10B981",
    "#F59E0B",
    "#8B5CF6",
    "#EC4899",
    "#6366F1",
    "#14B8A6",
    "#F97316",
    "#84CC16",
] as const;

export const CATEGORY_ICONS = [
    "📚",
    "📦",
    "🔧",
    "🎁",
    "📝",
    "💼",
    "🏠",
    "✈️",
    "🍔",
    "💊",
] as const;

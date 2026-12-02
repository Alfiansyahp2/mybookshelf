import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Plus, FolderOpen } from "lucide-react";
import { useTranslation } from "react-i18next";
import { devError } from "@shared/lib/logger";
import BookLoader from "@shared/components/ui/BookLoader";
import {
    useExpenseCategories,
    useCreateExpenseCategory,
    useUpdateExpenseCategory,
    useDeleteExpenseCategory,
} from "../hooks/useExpenseCategories";
import type { ExpenseCategory } from "../types/accounting";
import CategoryCard from "./category-manager/CategoryCard";
import CategoryFormModal from "./category-manager/CategoryFormModal";
import {
    DEFAULT_CATEGORY_FORM_DATA,
    type CategoryFormData,
} from "./category-manager/types";

interface CategoryManagerProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function CategoryManager({
    isOpen,
    onClose,
}: CategoryManagerProps) {
    const { t } = useTranslation();
    const { data: categories = [], isLoading } = useExpenseCategories();
    const createCategory = useCreateExpenseCategory();
    const updateCategory = useUpdateExpenseCategory();
    const deleteCategory = useDeleteExpenseCategory();

    const [showCreateModal, setShowCreateModal] = useState(false);
    const [editingCategory, setEditingCategory] =
        useState<ExpenseCategory | null>(null);
    const [formData, setFormData] = useState<CategoryFormData>(
        DEFAULT_CATEGORY_FORM_DATA,
    );

    const resetForm = () => {
        setFormData({ ...DEFAULT_CATEGORY_FORM_DATA });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingCategory) {
                await updateCategory.mutateAsync({
                    id: editingCategory.id,
                    data: formData,
                });
            } else {
                await createCategory.mutateAsync(formData);
            }
            setShowCreateModal(false);
            setEditingCategory(null);
            resetForm();
        } catch (error) {
            devError("Error saving category:", error);
        }
    };

    const handleDelete = async (categoryId: string) => {
        if (
            window.confirm(
                t(
                    "accounting.category_manager.confirm_delete",
                    "Are you sure you want to delete this category?",
                ),
            )
        ) {
            try {
                await deleteCategory.mutateAsync(categoryId);
            } catch (error) {
                devError("Error deleting category:", error);
            }
        }
    };

    const openCreateModal = () => {
        resetForm();
        setEditingCategory(null);
        setShowCreateModal(true);
    };

    const openEditModal = (category: ExpenseCategory) => {
        setEditingCategory(category);
        setFormData({
            name: category.name,
            description: category.description || "",
            color: category.color,
            icon: category.icon || "📁",
            monthly_budget: category.monthly_budget || 0,
        });
        setShowCreateModal(true);
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
                onClick={onClose}
            >
                <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.95, opacity: 0 }}
                    onClick={(e) => e.stopPropagation()}
                    className="bg-cream border border-beige rounded-lg shadow-sm-xl max-w-4xl w-full max-h-[90vh] overflow-hidden"
                >
                    {/* Header */}
                    <div className="flex items-center justify-between p-6 border-b border-beige">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-beige rounded-lg">
                                <FolderOpen className="w-6 h-6 text-walnut" />
                            </div>
                            <div>
                                <h2 className="text-xl font-semibold text-darkBrown">
                                    {t(
                                        "accounting.category_manager.title",
                                        "Expense Categories",
                                    )}
                                </h2>
                                <p className="text-sm text-walnut/80">
                                    {t(
                                        "accounting.category_manager.subtitle",
                                        "Manage your expense categories and budgets",
                                    )}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={openCreateModal}
                                className="flex items-center gap-2 px-4 py-2 bg-walnut text-cream rounded-lg hover:bg-darkBrown transition-colors"
                            >
                                <Plus className="w-4 h-4" />
                                {t(
                                    "accounting.category_manager.new_category",
                                    "New Category",
                                )}
                            </button>
                            <button
                                onClick={onClose}
                                className="p-2 hover:bg-beige rounded-lg transition-colors"
                            >
                                <X className="w-5 h-5 text-walnut/80" />
                            </button>
                        </div>
                    </div>

                    {/* Category List */}
                    <div
                        className="p-6 overflow-y-auto"
                        style={{ maxHeight: "calc(90vh - 200px)" }}
                    >
                        {isLoading ? (
                            <BookLoader
                                size="sm"
                                className="py-10"
                                label={t(
                                    "accounting.loading_categories",
                                    "Memuat kategori...",
                                )}
                            />
                        ) : categories.length === 0 ? (
                            <div className="text-center py-12">
                                <FolderOpen className="w-12 h-12 mx-auto text-walnut/40 mb-4" />
                                <p className="text-walnut/80 mb-4">
                                    {t(
                                        "accounting.category_manager.no_categories",
                                        "No categories yet",
                                    )}
                                </p>
                                <button
                                    onClick={openCreateModal}
                                    className="text-walnut hover:text-darkBrown font-medium"
                                >
                                    {t(
                                        "accounting.category_manager.create_first",
                                        "Create your first category",
                                    )}
                                </button>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {categories.map((category: ExpenseCategory) => (
                                    <CategoryCard
                                        key={category.id}
                                        category={category}
                                        onEdit={() => openEditModal(category)}
                                        onDelete={() =>
                                            handleDelete(category.id)
                                        }
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                </motion.div>
            </motion.div>

            {/* Create/Edit Modal */}
            {showCreateModal && (
                <CategoryFormModal
                    isOpen={showCreateModal}
                    onClose={() => {
                        setShowCreateModal(false);
                        setEditingCategory(null);
                        resetForm();
                    }}
                    formData={formData}
                    setFormData={setFormData}
                    onSubmit={handleSubmit}
                    isEditing={!!editingCategory}
                />
            )}
        </AnimatePresence>
    );
}

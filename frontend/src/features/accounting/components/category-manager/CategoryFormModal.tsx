import { motion, AnimatePresence } from "framer-motion";
import { DollarSign } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
    CATEGORY_COLORS,
    CATEGORY_ICONS,
    type CategoryFormData,
} from "./types";

interface CategoryFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    formData: CategoryFormData;
    setFormData: (data: CategoryFormData) => void;
    onSubmit: (e: React.FormEvent) => void;
    isEditing: boolean;
}

export default function CategoryFormModal({
    isOpen,
    onClose,
    formData,
    setFormData,
    onSubmit,
    isEditing,
}: CategoryFormModalProps) {
    const { t } = useTranslation();

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-60 p-4"
                onClick={onClose}
            >
                <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.95, opacity: 0 }}
                    onClick={(e) => e.stopPropagation()}
                    className="bg-cream border border-beige rounded-lg shadow-sm-xl max-w-md w-full"
                >
                    <div className="p-6 border-b border-beige">
                        <h3 className="text-lg font-semibold text-darkBrown">
                            {isEditing
                                ? t(
                                      "accounting.category_manager.edit_category",
                                      "Edit Category",
                                  )
                                : t(
                                      "accounting.category_manager.new_category",
                                      "New Category",
                                  )}
                        </h3>
                    </div>

                    <form onSubmit={onSubmit} className="p-6 space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-darkBrown mb-2">
                                {t(
                                    "accounting.category_manager.name",
                                    "Name *",
                                )}
                            </label>
                            <input
                                type="text"
                                required
                                value={formData.name}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        name: e.target.value,
                                    })
                                }
                                className="w-full px-4 py-2 bg-white border border-beige rounded-lg focus:ring-2 focus:ring-walnut focus:outline-none"
                                placeholder={t(
                                    "accounting.category_manager.name_placeholder",
                                    "e.g., Books, Shipping",
                                )}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-darkBrown mb-2">
                                {t(
                                    "accounting.category_manager.description",
                                    "Description",
                                )}
                            </label>
                            <textarea
                                value={formData.description}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        description: e.target.value,
                                    })
                                }
                                rows={2}
                                className="w-full px-4 py-2 bg-white border border-beige rounded-lg focus:ring-2 focus:ring-walnut focus:outline-none"
                                placeholder={t(
                                    "accounting.category_manager.desc_placeholder",
                                    "Optional description",
                                )}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-darkBrown mb-2">
                                    {t(
                                        "accounting.category_manager.icon",
                                        "Icon",
                                    )}
                                </label>
                                <select
                                    value={formData.icon}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            icon: e.target.value,
                                        })
                                    }
                                    className="w-full px-4 py-2 bg-white border border-beige rounded-lg focus:ring-2 focus:ring-walnut focus:outline-none"
                                >
                                    {CATEGORY_ICONS.map((icon) => (
                                        <option key={icon} value={icon}>
                                            {icon}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-darkBrown mb-2">
                                    {t(
                                        "accounting.category_manager.color",
                                        "Color",
                                    )}
                                </label>
                                <div className="flex items-center gap-2">
                                    <input
                                        type="color"
                                        value={formData.color}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                color: e.target.value,
                                            })
                                        }
                                        className="w-10 h-10 rounded cursor-pointer"
                                    />
                                    <div className="flex gap-1">
                                        {CATEGORY_COLORS.slice(0, 5).map(
                                            (color) => (
                                                <button
                                                    key={color}
                                                    type="button"
                                                    onClick={() =>
                                                        setFormData({
                                                            ...formData,
                                                            color,
                                                        })
                                                    }
                                                    className="w-6 h-6 rounded border-2 border-transparent hover:border-gray-400 transition-colors"
                                                    style={{
                                                        backgroundColor: color,
                                                    }}
                                                />
                                            ),
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-darkBrown mb-2">
                                {t(
                                    "accounting.category_manager.monthly_budget",
                                    "Monthly Budget",
                                )}
                            </label>
                            <div className="relative">
                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={formData.monthly_budget}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            monthly_budget:
                                                parseFloat(e.target.value) || 0,
                                        })
                                    }
                                    className="w-full px-4 py-2 pl-10 bg-white border border-beige rounded-lg focus:ring-2 focus:ring-walnut focus:outline-none"
                                    placeholder="0.00"
                                />
                                <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-walnut/50" />
                            </div>
                        </div>

                        <div className="flex items-center justify-end gap-3 pt-4">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-4 py-2 border border-beige bg-white text-walnut rounded-lg hover:bg-beige transition-colors"
                            >
                                {t(
                                    "accounting.category_manager.cancel",
                                    "Cancel",
                                )}
                            </button>
                            <button
                                type="submit"
                                className="px-4 py-2 bg-walnut text-cream rounded-lg hover:bg-darkBrown transition-colors"
                            >
                                {isEditing
                                    ? t(
                                          "accounting.category_manager.update",
                                          "Update",
                                      )
                                    : t(
                                          "accounting.category_manager.create",
                                          "Create",
                                      )}
                            </button>
                        </div>
                    </form>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}

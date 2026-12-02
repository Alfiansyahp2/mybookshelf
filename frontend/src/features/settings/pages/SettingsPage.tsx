import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";

import { useAuthUser, useLogout } from "@shared/hooks/useAuthSession";
import { clearAppStorage, clearStoredAuthUser } from "@shared/lib/authStorage";
import { useQueryClient } from "@tanstack/react-query";
import {
    User,
    Database,
    Info,
    Settings as SettingsIcon,
    LogOut,
} from "lucide-react";

// Import extracted components
import AccountSettings from "../components/AccountSettings";
import AppPreferences from "../components/AppPreferences";
import DataManagement from "../components/DataManagement";
import AboutSettings from "../components/AboutSettings";
import SEO from "@shared/components/ui/SEO";
import { useThemeStore } from "@shared/store/useThemeStore";

export default function Settings() {
    const { t } = useTranslation();
    const { data: authData } = useAuthUser();
    const authUser = authData?.user;
    const logout = useLogout();

    const queryClient = useQueryClient();
    const { isDarkMode } = useThemeStore();

    const [settings, setSettings] = useState({
        theme: isDarkMode ? "dark" : "light",
        notifications: true,
        emailUpdates: false,
        autoSave: true,
        readingReminders: true,
    });

    useEffect(() => {
        setSettings((prev) => ({
            ...prev,
            theme: isDarkMode ? "dark" : "light",
        }));
    }, [isDarkMode]);

    const [user, setUser] = useState({
        name: "User Name",
        email: "booklover@email.com",
        avatar: "U",
        memberSince: "2024",
    });

    useEffect(() => {
        if (authUser) {
            setUser({
                name: authUser.name,
                email: authUser.email,
                avatar: authUser.name.charAt(0).toUpperCase(),
                memberSince: authUser.created_at
                    ? new Date(authUser.created_at).getFullYear().toString()
                    : "2024",
            });
        }
    }, [authUser]);

    const [activeSection, setActiveSection] = useState("account");

    const handleLogout = async () => {
        try {
            await logout.mutateAsync();
        } finally {
            clearStoredAuthUser();
            queryClient.clear();
            window.location.href = "/login";
        }
    };

    const handleExportData = () => {
        const data = {
            settings,
            user,
            exportDate: new Date().toISOString(),
        };
        const blob = new Blob([JSON.stringify(data, null, 2)], {
            type: "application/json",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "mybookshelf-data.json";
        a.click();
        URL.revokeObjectURL(url);
    };

    const handleClearData = () => {
        if (confirm(t("settings.confirm_clear"))) {
            clearAppStorage();
            queryClient.clear();
            window.location.reload();
        }
    };

    const sections = {
        account: {
            title: t("settings.sections.account"),
            icon: User,
        },
        preferences: {
            title: t("settings.sections.preferences"),
            icon: SettingsIcon,
        },
        data: {
            title: t("settings.sections.data"),
            icon: Database,
        },
        about: {
            title: t("settings.sections.about"),
            icon: Info,
        },
    };

    return (
        <div className="p-4 md:p-8 pt-[76px] md:pt-[88px] max-w-7xl mx-auto">
            <SEO title={t("navigation.settings", "Settings")} />
            {/* Header */}
            <div className="mb-8">
                <h1 className="text-3xl md:text-4xl font-serif font-semibold text-ink mb-2">
                    {t("settings.title")}
                </h1>
                <p className="text-walnut/80 dark:text-cream/65">
                    {t("settings.subtitle")}
                </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
                {/* Sidebar Navigation */}
                <div className="md:col-span-1">
                    <div className="bg-surface/95 rounded-2xl border border-walnut/15 dark:border-walnut/30 shadow-sm overflow-hidden backdrop-blur-sm">
                        {/* User Profile Card */}
                        <div
                            className="p-6 border-b border-walnut/15 dark:border-walnut/30"
                            style={{ background: "var(--app-banner-bg)" }}
                        >
                            <div className="flex items-center gap-4">
                                <div className="w-16 h-16 bg-white/15 backdrop-blur-sm rounded-full flex items-center justify-center text-white text-2xl font-bold border border-white/20">
                                    {user.avatar}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h3 className="text-lg font-semibold text-white truncate">
                                        {user.name}
                                    </h3>
                                    <p className="text-sm text-white/80 truncate">
                                        {user.email}
                                    </p>
                                    <p className="text-xs text-white/65 mt-1">
                                        {t("settings.member_since", {
                                            year: user.memberSince,
                                        })}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Navigation */}
                        <nav className="p-2">
                            {Object.entries(sections).map(([key, section]) => {
                                const Icon = section.icon;
                                const isActive = activeSection === key;

                                return (
                                    <button
                                        key={key}
                                        onClick={() => setActiveSection(key)}
                                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                                            isActive
                                                ? "bg-walnut text-white shadow-md"
                                                : "text-walnut/80 dark:text-cream/75 hover:bg-walnut/10 dark:hover:bg-walnut/20"
                                        }`}
                                    >
                                        <Icon className="w-5 h-5" />
                                        <span className="font-medium">
                                            {section.title}
                                        </span>
                                    </button>
                                );
                            })}
                        </nav>
                    </div>

                    {/* Quick Actions */}
                    <div className="mt-4 space-y-3">
                        <button
                            onClick={handleLogout}
                            className="w-full flex items-center gap-3 px-4 py-3 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 rounded-xl hover:bg-red-100 dark:hover:bg-red-950/60 border border-red-200/60 dark:border-red-900/40 transition-colors"
                        >
                            <LogOut className="w-5 h-5" />
                            <span className="font-medium">
                                {t("settings.sign_out")}
                            </span>
                        </button>
                    </div>
                </div>

                {/* Main Content */}
                <div className="md:col-span-2">
                    {activeSection === "account" && <AccountSettings />}
                    {activeSection === "preferences" && (
                        <AppPreferences
                            settings={settings}
                            setSettings={setSettings}
                        />
                    )}
                    {activeSection === "data" && (
                        <DataManagement
                            handleExportData={handleExportData}
                            handleClearData={handleClearData}
                        />
                    )}
                    {activeSection === "about" && <AboutSettings />}
                </div>
            </div>
        </div>
    );
}

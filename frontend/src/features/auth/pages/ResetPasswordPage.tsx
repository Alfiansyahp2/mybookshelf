import { useState, type FormEvent } from "react";
import type { AxiosError } from "axios";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
    AlertTriangle,
    ArrowLeft,
    CheckCircle2,
    Eye,
    EyeOff,
    Lock,
} from "lucide-react";
import SEO from "@shared/components/ui/SEO";
import { BookInlineLoader } from "@shared/components/ui/BookLoader";
import { useNotifications } from "@shared/store/useNotificationStore";
import { useResetPassword } from "../hooks/useAuth";

export default function ResetPasswordPage() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const resetPassword = useResetPassword();
    const addNotification = useNotifications((s) => s.addNotification);

    const token = searchParams.get("token")?.trim() || "";
    const email = searchParams.get("email")?.trim() || "";
    const hasResetParams = Boolean(token && email);

    const [password, setPassword] = useState("");
    const [passwordConfirmation, setPasswordConfirmation] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [validationError, setValidationError] = useState<string | null>(null);

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        setValidationError(null);

        if (password !== passwordConfirmation) {
            setValidationError(
                t(
                    "auth.reset.password_mismatch",
                    "Password confirmation does not match.",
                ),
            );
            return;
        }

        resetPassword.mutate(
            {
                token,
                email,
                password,
                password_confirmation: passwordConfirmation,
            },
            {
                onSuccess: () => {
                    setIsSuccess(true);
                    addNotification({
                        title: t("auth.reset.success_title", "Password Updated"),
                        message: t(
                            "auth.reset.success_desc",
                            "Your password has been reset. Please sign in with your new password.",
                        ),
                        type: "success",
                    });
                },
                onError: (err) => {
                    const axiosErr = err as AxiosError<{
                        message?: string;
                        errors?: Record<string, string[]>;
                    }>;
                    const firstFieldError = Object.values(
                        axiosErr.response?.data?.errors ?? {},
                    )[0]?.[0];
                    setValidationError(
                        firstFieldError ||
                            axiosErr.response?.data?.message ||
                            t(
                                "auth.reset.failed",
                                "Unable to reset password. The link may have expired.",
                            ),
                    );
                },
            },
        );
    };

    return (
        <div className="min-h-screen bg-cream dark:bg-[#0a0e1a] flex items-center justify-center p-4">
            <SEO
                title={t("auth.reset.page_title", "Reset Password")}
                description={t(
                    "auth.reset.page_desc",
                    "Set a new password for your A'Bookshelf account.",
                )}
            />
            <div className="w-full max-w-md bg-surface/95 border border-walnut/15 dark:border-walnut/30 rounded-2xl p-6 sm:p-8 shadow-lg space-y-5">
                {!hasResetParams ? (
                    <div className="text-center space-y-4">
                        <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto" />
                        <h1 className="text-xl font-serif font-bold text-ink">
                            {t("auth.reset.invalid_title", "Invalid Reset Link")}
                        </h1>
                        <p className="text-sm text-walnut/75 dark:text-cream/75">
                            {t(
                                "auth.reset.invalid_desc",
                                "This password reset link is incomplete or invalid. Please request a new one.",
                            )}
                        </p>
                        <div className="pt-2 flex flex-col gap-2">
                            <Link
                                to="/forgot-password"
                                className="w-full py-2.5 px-4 bg-walnut hover:bg-darkBrown text-white rounded-xl font-medium text-sm transition-colors"
                            >
                                {t(
                                    "auth.reset.request_new",
                                    "Request New Reset Link",
                                )}
                            </Link>
                            <Link
                                to="/login"
                                className="inline-flex items-center justify-center gap-1.5 text-sm font-medium text-walnut dark:text-gold hover:underline pt-1"
                            >
                                <ArrowLeft className="w-4 h-4" />
                                {t("auth.forgot.back_to_login", "Back to Sign In")}
                            </Link>
                        </div>
                    </div>
                ) : isSuccess ? (
                    <div className="text-center space-y-4">
                        <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                        <h1 className="text-xl font-serif font-bold text-ink">
                            {t("auth.reset.success_title", "Password Updated")}
                        </h1>
                        <p className="text-sm text-walnut/75 dark:text-cream/75">
                            {t(
                                "auth.reset.success_desc",
                                "Your password has been reset. Please sign in with your new password.",
                            )}
                        </p>
                        <button
                            type="button"
                            onClick={() => navigate("/login", { replace: true })}
                            className="w-full py-2.5 px-4 bg-walnut hover:bg-darkBrown text-white rounded-xl font-medium text-sm transition-colors cursor-pointer"
                        >
                            {t("auth.reset.go_login", "Sign In Now")}
                        </button>
                    </div>
                ) : (
                    <>
                        <div className="text-center space-y-1.5">
                            <h1 className="text-xl font-serif font-bold text-ink">
                                {t("auth.reset.heading", "Set New Password")}
                            </h1>
                            <p className="text-xs text-walnut/75 dark:text-cream/70 break-all">
                                {email}
                            </p>
                        </div>

                        {validationError && (
                            <div
                                role="alert"
                                className="p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/40 text-xs text-red-700 dark:text-red-300"
                            >
                                {validationError}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label
                                    htmlFor="reset-password"
                                    className="block text-xs font-bold tracking-wider text-walnut dark:text-cream/80 uppercase mb-1.5"
                                >
                                    {t("auth.reset.new_password", "New Password")}
                                </label>
                                <div className="relative">
                                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-walnut/70 dark:text-gold w-4 h-4" />
                                    <input
                                        id="reset-password"
                                        type={showPassword ? "text" : "password"}
                                        required
                                        minLength={8}
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="••••••••"
                                        className="w-full pl-10 pr-10 py-2.5 bg-surfaceAlt border border-walnut/20 dark:border-walnut/35 rounded-xl focus:outline-none focus:ring-2 focus:ring-walnut/30 text-sm text-ink placeholder:text-walnut/45"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((prev) => !prev)}
                                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-walnut/50 hover:text-ink transition-colors"
                                        aria-label={t(
                                            "common.toggle_password",
                                            "Toggle password visibility",
                                        )}
                                    >
                                        {showPassword ? (
                                            <EyeOff size={16} />
                                        ) : (
                                            <Eye size={16} />
                                        )}
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="reset-password-confirm"
                                    className="block text-xs font-bold tracking-wider text-walnut dark:text-cream/80 uppercase mb-1.5"
                                >
                                    {t(
                                        "auth.reset.confirm_password",
                                        "Confirm New Password",
                                    )}
                                </label>
                                <div className="relative">
                                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-walnut/70 dark:text-gold w-4 h-4" />
                                    <input
                                        id="reset-password-confirm"
                                        type={showPassword ? "text" : "password"}
                                        required
                                        minLength={8}
                                        value={passwordConfirmation}
                                        onChange={(e) =>
                                            setPasswordConfirmation(e.target.value)
                                        }
                                        placeholder="••••••••"
                                        className="w-full pl-10 pr-4 py-2.5 bg-surfaceAlt border border-walnut/20 dark:border-walnut/35 rounded-xl focus:outline-none focus:ring-2 focus:ring-walnut/30 text-sm text-ink placeholder:text-walnut/45"
                                    />
                                </div>
                                <p className="mt-1.5 text-[11px] text-walnut/65 dark:text-cream/60">
                                    {t(
                                        "auth.reset.password_hint",
                                        "At least 8 characters including letters and numbers.",
                                    )}
                                </p>
                            </div>

                            <button
                                type="submit"
                                disabled={resetPassword.isPending}
                                className="w-full py-2.5 px-4 bg-walnut hover:bg-darkBrown text-white rounded-xl font-semibold text-sm transition-colors disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
                            >
                                {resetPassword.isPending ? (
                                    <BookInlineLoader tone="light" />
                                ) : (
                                    t("auth.reset.submit_btn", "Reset Password")
                                )}
                            </button>
                        </form>
                    </>
                )}
            </div>
        </div>
    );
}

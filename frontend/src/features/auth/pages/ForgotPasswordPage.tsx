import { useState, type FormEvent } from "react";
import type { AxiosError } from "axios";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, CheckCircle2, KeyRound, Mail } from "lucide-react";
import SEO from "@shared/components/ui/SEO";
import { BookInlineLoader } from "@shared/components/ui/BookLoader";
import { useNotifications } from "@shared/store/useNotificationStore";
import { useForgotPassword } from "../hooks/useAuth";

export default function ForgotPasswordPage() {
    const { t } = useTranslation();
    const forgotPassword = useForgotPassword();
    const addNotification = useNotifications((s) => s.addNotification);

    const [email, setEmail] = useState("");
    const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        const trimmed = email.trim();
        if (!trimmed) return;

        forgotPassword.mutate(
            { email: trimmed },
            {
                onSuccess: () => {
                    setSubmittedEmail(trimmed);
                },
                onError: (err) => {
                    const axiosErr = err as AxiosError<{
                        message?: string;
                        errors?: Record<string, string[]>;
                    }>;
                    const firstValidationError = Object.values(
                        axiosErr.response?.data?.errors ?? {},
                    )[0]?.[0];
                    addNotification({
                        title: t("common.error", "Failed"),
                        message:
                            firstValidationError ||
                            axiosErr.response?.data?.message ||
                            t(
                                "auth.forgot.failed",
                                "Unable to process password reset request.",
                            ),
                        type: "warning",
                    });
                },
            },
        );
    };

    return (
        <div className="min-h-screen bg-cream dark:bg-[#0a0e1a] flex items-center justify-center p-4">
            <SEO
                title={t("auth.forgot.page_title", "Forgot Password")}
                description={t(
                    "auth.forgot.page_desc",
                    "Request a password reset link for your A'Bookshelf account.",
                )}
            />
            <div className="w-full max-w-md bg-surface/95 border border-walnut/15 dark:border-walnut/30 rounded-2xl p-6 sm:p-8 shadow-lg space-y-5">
                {submittedEmail ? (
                    <div className="text-center space-y-4">
                        <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                        <h1 className="text-xl font-serif font-bold text-ink">
                            {t("auth.forgot.sent_title", "Check Your Email")}
                        </h1>
                        <p className="text-sm text-walnut/75 dark:text-cream/75">
                            {t(
                                "auth.forgot.sent_desc",
                                "If an account is registered for {{email}}, a password reset link has been sent.",
                                { email: submittedEmail },
                            )}
                        </p>
                        <div className="pt-2 flex flex-col gap-2">
                            <button
                                type="button"
                                onClick={() => setSubmittedEmail(null)}
                                className="w-full py-2.5 px-4 rounded-xl border border-walnut/25 text-ink hover:bg-walnut/5 font-medium text-sm transition-colors cursor-pointer"
                            >
                                {t("auth.forgot.try_another", "Use another email")}
                            </button>
                            <Link
                                to="/login"
                                className="inline-flex items-center justify-center gap-1.5 text-sm font-medium text-walnut dark:text-gold hover:underline pt-1"
                            >
                                <ArrowLeft className="w-4 h-4" />
                                {t("auth.forgot.back_to_login", "Back to Sign In")}
                            </Link>
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="text-center space-y-2">
                            <div className="w-12 h-12 rounded-2xl bg-walnut/10 dark:bg-gold/10 text-walnut dark:text-gold flex items-center justify-center mx-auto">
                                <KeyRound className="w-6 h-6" />
                            </div>
                            <h1 className="text-xl font-serif font-bold text-ink">
                                {t("auth.forgot.heading", "Forgot Password")}
                            </h1>
                            <p className="text-sm text-walnut/75 dark:text-cream/70">
                                {t(
                                    "auth.forgot.subtitle",
                                    "Enter the email linked to your account and we will send a password reset link.",
                                )}
                            </p>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label
                                    htmlFor="forgot-email"
                                    className="block text-xs font-bold tracking-wider text-walnut dark:text-cream/80 uppercase mb-1.5"
                                >
                                    {t("login.email", "Email Address")}
                                </label>
                                <div className="relative">
                                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-walnut/70 dark:text-gold w-4 h-4" />
                                    <input
                                        id="forgot-email"
                                        type="email"
                                        required
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="your@email.com"
                                        className="w-full pl-10 pr-4 py-2.5 bg-surfaceAlt border border-walnut/20 dark:border-walnut/35 rounded-xl focus:outline-none focus:ring-2 focus:ring-walnut/30 text-sm text-ink placeholder:text-walnut/45"
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={forgotPassword.isPending}
                                className="w-full py-2.5 px-4 bg-walnut hover:bg-darkBrown text-white rounded-xl font-semibold text-sm transition-colors disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
                            >
                                {forgotPassword.isPending ? (
                                    <BookInlineLoader tone="light" />
                                ) : (
                                    t(
                                        "auth.forgot.submit_btn",
                                        "Send Reset Link",
                                    )
                                )}
                            </button>
                        </form>

                        <div className="text-center pt-1">
                            <Link
                                to="/login"
                                className="inline-flex items-center justify-center gap-1.5 text-sm font-medium text-walnut dark:text-gold hover:underline"
                            >
                                <ArrowLeft className="w-4 h-4" />
                                {t("auth.forgot.back_to_login", "Back to Sign In")}
                            </Link>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

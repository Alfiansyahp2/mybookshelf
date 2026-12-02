import { useEffect } from "react";
import type { AxiosError } from "axios";
import { Link, useLocation, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CheckCircle2, MailCheck, AlertTriangle, RefreshCw } from "lucide-react";
import SEO from "@shared/components/ui/SEO";
import {
    useAuthUser,
    useResendVerification,
    useVerifyEmail,
} from "@shared/hooks/useAuthSession";
import { useNotifications } from "@shared/store/useNotificationStore";

export default function VerifyEmailPage() {
    const { t } = useTranslation();
    const { id, hash } = useParams<{ id?: string; hash?: string }>();
    const location = useLocation();
    const { data: authData } = useAuthUser();
    const verifyEmail = useVerifyEmail();
    const resendVerification = useResendVerification();
    const addNotification = useNotifications((s) => s.addNotification);

    const searchParams = new URLSearchParams(location.search);
    const targetId = id || searchParams.get("id") || "";
    const targetHash = hash || searchParams.get("hash") || "";
    const hasVerificationParams = Boolean(targetId && targetHash);

    useEffect(() => {
        if (!hasVerificationParams || verifyEmail.isSuccess || verifyEmail.isPending || verifyEmail.isError) {
            return;
        }
        verifyEmail.mutate({
            id: targetId,
            hash: targetHash,
            queryString: location.search,
        });
    }, [
        hasVerificationParams,
        targetId,
        targetHash,
        location.search,
        verifyEmail,
    ]);

    const handleResend = () => {
        resendVerification.mutate(undefined, {
            onSuccess: (res) => {
                addNotification({
                    title: t("auth.verify.resent_title", "Tautan Terkirim"),
                    message: res?.verified
                        ? t(
                              "auth.verify.already_verified",
                              "Email kamu sudah terverifikasi.",
                          )
                        : t(
                              "auth.verify.resent_desc",
                              "Silakan periksa kotak masuk email kamu untuk tautan verifikasi baru.",
                          ),
                    type: "success",
                });
            },
            onError: (err) => {
                const axiosErr = err as AxiosError<{ message?: string }>;
                addNotification({
                    title: t("common.error", "Gagal"),
                    message:
                        axiosErr.response?.data?.message ||
                        t(
                            "auth.verify.resend_failed",
                            "Gagal mengirim ulang email verifikasi.",
                        ),
                    type: "warning",
                });
            },
        });
    };

    const isVerified = Boolean(
        verifyEmail.isSuccess || authData?.user?.email_verified_at,
    );

    return (
        <div className="min-h-screen bg-cream dark:bg-[#0a0e1a] flex items-center justify-center p-4">
            <SEO title={t("auth.verify.page_title", "Verifikasi Email")} />
            <div className="w-full max-w-md bg-surface/95 border border-walnut/15 dark:border-walnut/30 rounded-2xl p-6 sm:p-8 shadow-lg text-center space-y-4">
                {verifyEmail.isPending ? (
                    <>
                        <MailCheck className="w-12 h-12 text-walnut dark:text-gold mx-auto animate-pulse" />
                        <h1 className="text-xl font-serif font-bold text-ink">
                            {t(
                                "auth.verify.verifying",
                                "Memverifikasi Email...",
                            )}
                        </h1>
                        <p className="text-sm text-walnut/75 dark:text-cream/70">
                            {t(
                                "auth.verify.please_wait",
                                "Mohon tunggu sebentar selagi tautan diverifikasi.",
                            )}
                        </p>
                    </>
                ) : verifyEmail.isError ? (
                    <>
                        <AlertTriangle className="w-12 h-12 text-red-500 mx-auto" />
                        <h1 className="text-xl font-serif font-bold text-ink">
                            {t(
                                "auth.verify.invalid_link",
                                "Tautan Verifikasi Tidak Valid atau Kedaluwarsa",
                            )}
                        </h1>
                        <p className="text-sm text-walnut/75 dark:text-cream/70">
                            {t(
                                "auth.verify.request_new",
                                "Kamu dapat meminta tautan verifikasi baru jika sudah masuk ke akunmu.",
                            )}
                        </p>
                    </>
                ) : isVerified ? (
                    <>
                        <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                        <h1 className="text-xl font-serif font-bold text-ink">
                            {t(
                                "auth.verify.success_title",
                                "Email Terverifikasi",
                            )}
                        </h1>
                        <p className="text-sm text-walnut/75 dark:text-cream/70">
                            {t(
                                "auth.verify.success_desc",
                                "Alamat email akun kamu sudah aktif dan terverifikasi.",
                            )}
                        </p>
                    </>
                ) : (
                    <>
                        <MailCheck className="w-12 h-12 text-walnut dark:text-gold mx-auto" />
                        <h1 className="text-xl font-serif font-bold text-ink">
                            {t(
                                "auth.verify.pending_title",
                                "Verifikasi Alamat Email Kamu",
                            )}
                        </h1>
                        <p className="text-sm text-walnut/75 dark:text-cream/70">
                            {t(
                                "auth.verify.pending_desc",
                                "Klik tautan verifikasi yang dikirim ke email kamu atau kirim ulang tautan di bawah.",
                            )}
                        </p>
                    </>
                )}

                <div className="pt-2 flex flex-col gap-2.5">
                    {!isVerified && authData?.user && (
                        <button
                            type="button"
                            onClick={handleResend}
                            disabled={resendVerification.isPending}
                            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-walnut hover:bg-darkBrown text-white rounded-xl text-sm font-medium transition-colors disabled:opacity-50"
                        >
                            <RefreshCw
                                className={`w-4 h-4 ${resendVerification.isPending ? "animate-spin" : ""}`}
                            />
                            {t(
                                "auth.verify.resend_btn",
                                "Kirim Ulang Email Verifikasi",
                            )}
                        </button>
                    )}

                    <Link
                        to={authData?.user ? "/dashboard" : "/login"}
                        className="w-full inline-flex items-center justify-center px-4 py-2.5 border border-walnut/20 text-walnut dark:text-gold rounded-xl text-sm font-medium hover:bg-walnut/5 transition-colors"
                    >
                        {authData?.user
                            ? t("common.back_to_dashboard", "Kembali ke Dashboard")
                            : t("login.sign_in", "Sign In")}
                    </Link>
                </div>
            </div>
        </div>
    );
}

import { Navigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuthUser } from "@shared/hooks/useAuthSession";
import BookLoader from "@shared/components/ui/BookLoader";

export default function ProtectedRoute({
    children,
}: {
    children: React.ReactNode;
}) {
    const { t } = useTranslation();
    const { data, isLoading, isError } = useAuthUser();

    if (isLoading) {
        return (
            <BookLoader
                variant="fullscreen"
                showBrand
                label={t("common.loading_sanctuary", "Membuka ruang bacamu...")}
            />
        );
    }

    if (isError || !data?.user) {
        return <Navigate to="/login" replace />;
    }

    return <>{children}</>;
}

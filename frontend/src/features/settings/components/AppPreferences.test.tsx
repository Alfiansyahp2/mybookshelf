import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { useThemeStore } from "@shared/store/useThemeStore";
import { renderWithProviders } from "../../../test/testUtils";
import AppPreferences from "./AppPreferences";

describe("AppPreferences", () => {
    beforeEach(() => {
        localStorage.clear();
        useThemeStore.setState({
            isDarkMode: false,
            palette: "parchment",
            lightPalette: "parchment",
            darkPalette: "espresso",
        });
    });

    it("renders four unified palettes and updates both Light and Dark variants together", () => {
        const setSettings = vi.fn();
        renderWithProviders(
            <AppPreferences
                settings={{
                    theme: "light",
                    notifications: true,
                    emailUpdates: false,
                    autoSave: true,
                    readingReminders: true,
                }}
                setSettings={setSettings}
            />,
        );

        expect(screen.getByText("Warm Parchment & Espresso")).toBeInTheDocument();
        expect(screen.getByText("Botanical Sage & Forest")).toBeInTheDocument();
        expect(screen.getByText("Archival & Midnight Ink")).toBeInTheDocument();
        expect(screen.getByText("Rosewood & Velvet Copper")).toBeInTheDocument();

        // Separate headings should no longer exist
        expect(
            screen.queryByText("Light Mode Palettes"),
        ).not.toBeInTheDocument();
        expect(
            screen.queryByText("Dark Mode Palettes"),
        ).not.toBeInTheDocument();

        const sageBtn = screen
            .getByText("Botanical Sage & Forest")
            .closest("button");
        expect(sageBtn).not.toBeNull();
        fireEvent.click(sageBtn!);

        expect(sageBtn).toHaveAttribute("aria-pressed", "true");
        expect(useThemeStore.getState().palette).toBe("sage");
        expect(useThemeStore.getState().lightPalette).toBe("sage");
        expect(useThemeStore.getState().darkPalette).toBe("forest");

        // Live theme preview updates both paired light & dark cards atomically
        expect(screen.getByText("Botanical Sage")).toBeInTheDocument();
        expect(screen.getByText("Forest Study")).toBeInTheDocument();
    });
});

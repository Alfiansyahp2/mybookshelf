import { create } from "zustand";
import {
    APP_PALETTES,
    DARK_PALETTES,
    LIGHT_PALETTES,
    getUnifiedPalette,
    resolveUnifiedPaletteIdFromDark,
    type AppPaletteId,
    type DarkPaletteId,
    type LightPaletteId,
} from "@shared/constants/appPalettes";

interface ThemeState {
    isDarkMode: boolean;
    palette: AppPaletteId;
    lightPalette: LightPaletteId;
    darkPalette: DarkPaletteId;
    toggleDarkMode: () => void;
    setDarkMode: (val: boolean) => void;
    setPalette: (id: AppPaletteId) => void;
    setLightPalette: (id: LightPaletteId) => void;
    setDarkPalette: (id: DarkPaletteId) => void;
}

const getInitialTheme = (): boolean => {
    if (typeof window === "undefined") return false;
    try {
        return localStorage.getItem("theme") === "dark";
    } catch {
        return false;
    }
};

const getInitialUnifiedPalette = (isDark: boolean): AppPaletteId => {
    if (typeof window === "undefined") return "parchment";
    try {
        const storedUnified = localStorage.getItem("app_palette");
        if (APP_PALETTES.some((p) => p.id === storedUnified)) {
            return storedUnified as AppPaletteId;
        }

        if (isDark) {
            const storedDark = localStorage.getItem("app_dark_palette");
            if (DARK_PALETTES.some((p) => p.id === storedDark)) {
                return resolveUnifiedPaletteIdFromDark(
                    storedDark as DarkPaletteId,
                );
            }
        }

        const storedLight = localStorage.getItem("app_light_palette");
        if (LIGHT_PALETTES.some((p) => p.id === storedLight)) {
            return storedLight as AppPaletteId;
        }
    } catch {}
    return "parchment";
};

const persistPalettePair = (id: AppPaletteId) => {
    const pair = getUnifiedPalette(id);
    try {
        localStorage.setItem("app_palette", pair.id);
        localStorage.setItem("app_light_palette", pair.lightId);
        localStorage.setItem("app_dark_palette", pair.darkId);
    } catch {}
    return pair;
};

const syncDomThemeClass = (isDark: boolean) => {
    if (typeof document === "undefined") return;
    if (isDark) {
        document.documentElement.classList.add("dark");
        document.body.classList.add("dark");
    } else {
        document.documentElement.classList.remove("dark");
        document.body.classList.remove("dark");
    }
};

export const useThemeStore = create<ThemeState>((set) => {
    const initialDark = getInitialTheme();
    const initialPair = getUnifiedPalette(getInitialUnifiedPalette(initialDark));
    syncDomThemeClass(initialDark);

    const applyUnifiedPalette = (id: AppPaletteId) => {
        const pair = persistPalettePair(id);
        set({
            palette: pair.id,
            lightPalette: pair.lightId,
            darkPalette: pair.darkId,
        });
    };

    return {
        isDarkMode: initialDark,
        palette: initialPair.id,
        lightPalette: initialPair.lightId,
        darkPalette: initialPair.darkId,
        toggleDarkMode: () =>
            set((state) => {
                const next = !state.isDarkMode;
                try {
                    localStorage.setItem("theme", next ? "dark" : "light");
                } catch {}
                syncDomThemeClass(next);
                return { isDarkMode: next };
            }),
        setDarkMode: (val: boolean) => {
            try {
                localStorage.setItem("theme", val ? "dark" : "light");
            } catch {}
            syncDomThemeClass(val);
            set({ isDarkMode: val });
        },
        setPalette: applyUnifiedPalette,
        setLightPalette: (id: LightPaletteId) => applyUnifiedPalette(id),
        setDarkPalette: (id: DarkPaletteId) =>
            applyUnifiedPalette(resolveUnifiedPaletteIdFromDark(id)),
    };
});

export const BRAND = {
    cream: "rgb(var(--color-cream-rgb))",
    walnut: "rgb(var(--color-walnut-rgb))",
    darkBrown: "rgb(var(--app-ink-rgb))",
    gold: "rgb(var(--color-gold-rgb))",
    beige: "rgb(var(--color-beige-rgb))",
} as const;

export const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

export const fadeUp = (delay: number) => ({
    initial: { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.45, delay, ease: EASE_OUT_EXPO },
});

export type {
    DashboardBookSummary,
    DashboardTopReadBook,
} from "@shared/types/dashboard";

export interface DashboardGenreCount {
    name: string;
    count: number;
}

export interface DashboardStatusSlice {
    name: string;
    value: number;
    color: string;
}

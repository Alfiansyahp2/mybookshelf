/**
 * Shared class builder for secondary header action buttons (Search, Language, Theme, Notification)
 * so all four controls match across Light Mode, Dark Mode, and scrolled header states.
 */
export function headerActionPillClass(isScrolled: boolean): string {
    const base =
        "header-icon-btn flex items-center justify-center transition-all duration-300 border shadow-xs backdrop-blur-md";

    return isScrolled
        ? `${base} bg-surfaceAlt hover:bg-walnut/10 text-ink border-walnut/15 dark:border-walnut/30 rounded-full`
        : `${base} bg-walnut/10 hover:bg-walnut/20 text-walnut dark:text-cream border-transparent hover:border-walnut/20 dark:border-walnut/20 rounded-lg md:rounded-xl`;
}

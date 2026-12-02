type DateInput = Date | string | undefined | null;

function parseDateValue(input: DateInput): Date | null {
    if (!input) return null;
    const parsed = input instanceof Date ? input : new Date(input);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function formatDateWithOptions(
    input: DateInput,
    options: Intl.DateTimeFormatOptions,
    locale = "id-ID",
): string {
    const parsed = parseDateValue(input);
    if (!parsed) return "—";
    return parsed.toLocaleDateString(locale, options);
}

/**
 * Format an integer count or page number using locale grouping.
 */
export function formatNumber(value: number, locale = "id-ID"): string {
    return Math.round(value).toLocaleString(locale);
}

/**
 * Format an amount in Indonesian Rupiah.
 */
export function formatIdr(amount: number): string {
    return `Rp ${Math.round(amount).toLocaleString("id-ID")}`;
}

/**
 * Format a numeric value with its currency code.
 */
export function formatCurrencyAmount(amount: number, currency = "IDR"): string {
    if (currency.toUpperCase() === "IDR") {
        return formatIdr(amount);
    }

    return `${currency.toUpperCase()} ${amount.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

/**
 * Format a date into a concise localized short date (e.g., 27 Nov 2026).
 */
export function formatShortDate(input: DateInput, locale = "id-ID"): string {
    return formatDateWithOptions(
        input,
        {
            day: "numeric",
            month: "short",
            year: "numeric",
        },
        locale,
    );
}

/**
 * Format a date into a full localized day/month-name/year string.
 */
export function formatLongDate(input: DateInput, locale = "id-ID"): string {
    return formatDateWithOptions(
        input,
        {
            day: "numeric",
            month: "long",
            year: "numeric",
        },
        locale,
    );
}

/**
 * Format a date including weekday, day, month name, and year.
 */
export function formatFullDate(input: DateInput, locale = "id-ID"): string {
    return formatDateWithOptions(
        input,
        {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
        },
        locale,
    );
}

/**
 * Format a timestamp into a localized date and 24h time string.
 */
export function formatDateTime(input: DateInput, locale = "id-ID"): string {
    return formatDateWithOptions(
        input,
        {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        },
        locale,
    );
}

/**
 * Format a localized month and year heading (e.g., November 2026).
 */
export function formatMonthYear(input: DateInput, locale = "id-ID"): string {
    return formatDateWithOptions(
        input,
        {
            month: "long",
            year: "numeric",
        },
        locale,
    );
}

/**
 * Format a localized standalone month name.
 */
export function formatMonthName(
    input: DateInput,
    monthStyle: "short" | "long" = "short",
    locale = "id-ID",
): string {
    return formatDateWithOptions(input, { month: monthStyle }, locale);
}

/**
 * Format a localized day + short month label (e.g., 27 Nov).
 */
export function formatDayMonth(input: DateInput, locale = "id-ID"): string {
    return formatDateWithOptions(
        input,
        {
            day: "numeric",
            month: "short",
        },
        locale,
    );
}

/**
 * Format a localized short weekday label (e.g., Sen).
 */
export function formatWeekdayShort(
    input: DateInput,
    locale = "id-ID",
): string {
    return formatDateWithOptions(input, { weekday: "short" }, locale);
}

/**
 * Return YYYY-MM-DD in local time for calendar comparisons.
 */
export function toLocalDateKey(date: Date = new Date()): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

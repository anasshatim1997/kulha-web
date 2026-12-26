import { casablancaTimeZone } from "@/lib/time/casablanca";
import type { SiteLocale } from "@/lib/i18n/site-copy";

const tags: Record<SiteLocale, string> = { fr: "fr-MA", en: "en-MA", ar: "ar-MA" };

/** `29 nov. 2026`, or `2 déc.` when the year is the current one and `withYear` is false. */
export function formatDate(value: string, locale: SiteLocale, withYear = true): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat(tags[locale], {
        day: "numeric",
        month: "short",
        ...(withYear || date.getFullYear() !== new Date().getFullYear() ? { year: "numeric" } : {}),
        timeZone: casablancaTimeZone(date),
    }).format(date);
}

export function formatSize(bytes: number, locale: SiteLocale, units: { mb: string; kb: string }): string {
    const number = new Intl.NumberFormat(tags[locale], { maximumFractionDigits: 1 });
    return bytes < 1024 * 1024 ? `${number.format(Math.max(1, Math.round(bytes / 1024)))} ${units.kb}` : `${number.format(bytes / (1024 * 1024))} ${units.mb}`;
}

/** How close a due date is, for colouring it: late, within three days, or comfortable. */
export function dueTone(value: string | null, now = Date.now()): "late" | "soon" | "ok" | null {
    if (!value) return null;
    const due = Date.parse(value);
    if (Number.isNaN(due)) return null;
    if (due < now) return "late";
    return due - now < 3 * 24 * 60 * 60 * 1000 ? "soon" : "ok";
}

/** `3 déc., 09:12` */
export function formatDateTime(value: string, locale: SiteLocale): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat(tags[locale], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: casablancaTimeZone(date) }).format(date);
}

export function formatList(items: string[], locale: SiteLocale): string {
    return new Intl.ListFormat(tags[locale], { style: "long", type: "conjunction" }).format(items);
}

import type { SiteLocale } from "@/lib/i18n/site-copy";

/**
 * Moroccan phone numbers, checked the same way everywhere in the app.
 *
 * Accepted, with or without spaces, dots, dashes or brackets between the digits:
 *   National        06 12 34 56 78 · 07 12 34 56 78 · 05 22 12 34 56 (landline)
 *   International   +212 6 12 34 56 78 · 00212 6 12 34 56 78 · 212 6 12 34 56 78
 *   With the 0      +212 (0) 6 12 34 56 78
 *
 * The first digit after the 0 or the country code must be 5 (landline), 6 or 7 (mobile), followed by
 * eight more digits. This checks the format, not whether the number exists.
 */

/** Only digits, a plus sign, and the separators people type between digit groups. */
const ALLOWED_CHARACTERS = /^[+\d\s.\-()]+$/;

/** The same characters once the separators are removed: a prefix, then 5, 6 or 7 and eight digits. */
const COMPACT = /^(?:(?:(?:\+|00)?212)0?|0)([5-7]\d{8})$/;

const SEPARATORS = /[\s.\-()]/g;

/** Returns the number as `+212XXXXXXXXX`, or `null` when it is not a valid Moroccan number. */
export function normalizeMoroccanPhone(input: string): string | null {
    const text = input.trim();
    if (!ALLOWED_CHARACTERS.test(text)) return null;
    const match = COMPACT.exec(text.replace(SEPARATORS, ""));
    return match ? `+212${match[1]}` : null;
}

export function isValidMoroccanPhone(input: string): boolean {
    return normalizeMoroccanPhone(input) !== null;
}

/** In Arabic the examples are isolated left to right so the digits and the plus sign keep their order. */
const LTR_START = "\u2066";
const LTR_END = "\u2069";

export const phoneInvalidMessage: Record<SiteLocale, string> = {
    fr: "Entrez un numéro marocain valide, par exemple 06 12 34 56 78 ou +212 6 12 34 56 78.",
    en: "Enter a valid Moroccan phone number, for example 06 12 34 56 78 or +212 6 12 34 56 78.",
    ar: `أدخل رقم هاتف مغربياً صحيحاً، مثل ${LTR_START}06 12 34 56 78${LTR_END} أو ${LTR_START}+212 6 12 34 56 78${LTR_END}.`,
};
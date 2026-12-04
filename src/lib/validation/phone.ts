/**
 * Moroccan phone number validation.
 *
 * Accepts the national format (0 6 12 34 56 78) and the international formats
 * (+212 6 12 34 56 78, 00212 6 12 34 56 78, 212612345678), with optional
 * spaces, dots, dashes and parentheses as separators.
 *
 * After the country prefix, a number is 9 digits: a leading 5 (landline),
 * 6 or 7 (mobile) or 8 (service lines) followed by 8 more digits.
 */
const MOROCCAN_PHONE = /^(?:\+212|00212|212|0)[5-8]\d{8}$/;

/** Strips the separators people commonly type, keeping digits and a leading "+". */
export function normalizePhone(value: string): string {
    return value.trim().replace(/[\s.\-()]/g, "");
}

export function isValidMoroccanPhone(value: string): boolean {
    return MOROCCAN_PHONE.test(normalizePhone(value));
}
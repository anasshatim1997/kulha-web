import { describe, expect, it } from "vitest";
import { isValidMoroccanPhone, normalizeMoroccanPhone, phoneInvalidMessage } from "./phone";

describe("isValidMoroccanPhone", () => {
    it.each([
        ["0612345678", "national mobile"],
        ["0712345678", "national mobile, 07 range"],
        ["06 12 34 56 78", "national with spaces"],
        ["06.12.34.56.78", "national with dots"],
        ["06-12-34-56-78", "national with dashes"],
        ["0522 12 34 56", "landline"],
        ["+212612345678", "international"],
        ["+212 6 12 34 56 78", "international with spaces (the form placeholder)"],
        ["+212 (0) 6 12 34 56 78", "international with the trunk 0 in brackets"],
        ["+2120612345678", "international with the trunk 0"],
        ["00212612345678", "00 prefix"],
        ["212612345678", "country code without the plus"],
        ["+212 522 12 34 56", "international landline"],
        ["  0612345678  ", "surrounding spaces"],
    ])("accepts %s (%s)", (value) => {
        expect(isValidMoroccanPhone(value)).toBe(true);
    });

    it.each([
        ["", "empty"],
        ["   ", "only spaces"],
        ["123456790", "nine digits that do not start with 0 or 212"],
        ["06123456", "too short"],
        ["061234567890", "too long"],
        ["0412345678", "04 is not a Moroccan range"],
        ["0812345678", "08 is not accepted"],
        ["0012345678", "00 followed by a country-less number"],
        ["+33612345678", "a French number"],
        ["+2126123456789", "international with one digit too many"],
        ["+212 12 34 56 78", "international missing a digit"],
        ["06 12 34 56 7a", "a letter"],
        ["abcdefghij", "only letters"],
        ["+212+612345678", "a second plus sign"],
        ["0612345678 ext 4", "an extension"],
    ])("rejects %s (%s)", (value) => {
        expect(isValidMoroccanPhone(value)).toBe(false);
    });
});

describe("normalizeMoroccanPhone", () => {
    it("returns the +212 form for every accepted way of writing a number", () => {
        expect(normalizeMoroccanPhone("06 12 34 56 78")).toBe("+212612345678");
        expect(normalizeMoroccanPhone("+212 (0) 6 12 34 56 78")).toBe("+212612345678");
        expect(normalizeMoroccanPhone("00212 6 12 34 56 78")).toBe("+212612345678");
        expect(normalizeMoroccanPhone("0522 12 34 56")).toBe("+212522123456");
    });

    it("returns null when the number is not valid", () => {
        expect(normalizeMoroccanPhone("123456790")).toBeNull();
        expect(normalizeMoroccanPhone("")).toBeNull();
    });
});

describe("phoneInvalidMessage", () => {
    it("exists in French, English and Arabic and shows an example", () => {
        for (const locale of ["fr", "en", "ar"] as const) {
            expect(phoneInvalidMessage[locale]).toContain("06 12 34 56 78");
        }
    });

    it("keeps the Arabic examples in left-to-right order", () => {
        expect(phoneInvalidMessage.ar).toContain("\u2066+212 6 12 34 56 78\u2069");
    });
});
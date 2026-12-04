import { describe, expect, it } from "vitest";
import { isValidMoroccanPhone, normalizePhone } from "./phone";

describe("isValidMoroccanPhone", () => {
    it.each([
        "0612345678",
        "06 12 34 56 78",
        "+212 6 12 34 56 78",
        "+212612345678",
        "00212612345678",
        "0522-12-34-56"
    ])("accepts %s", (value) => {
        expect(isValidMoroccanPhone(value)).toBe(true);
    });

    it.each(["", "abc", "12345", "0112345678", "061234567", "06123456789", "+33 6 12 34 56 78"])(
        "rejects %s",
        (value) => {
            expect(isValidMoroccanPhone(value)).toBe(false);
        }
    );

    it("normalizes separators", () => {
        expect(normalizePhone(" +212 6-12.34 (56) 78 ")).toBe("+212612345678");
    });
});
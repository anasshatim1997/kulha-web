import { describe, expect, it } from "vitest";
import { HINT_COOKIES, readTopSlotHints } from "@/lib/offers/top-slot-hints";

const jar = (values: Record<string, string>) => ({ get: (name: string) => (name in values ? { value: values[name] } : undefined) });

describe("readTopSlotHints", () => {
  it("assigns a variant to a first-time visitor and keeps it sticky afterwards", () => {
    expect(readTopSlotHints(jar({}), () => 0.2).variant).toBe("A");
    expect(readTopSlotHints(jar({}), () => 0.8).variant).toBe("B");
    expect(readTopSlotHints(jar({ [HINT_COOKIES.variant]: "B" }), () => 0.1).variant).toBe("B");
  });

  it("ignores a tampered variant cookie", () => {
    expect(readTopSlotHints(jar({ [HINT_COOKIES.variant]: "Z" }), () => 0.9).variant).toBe("B");
  });

  it("reads the functional hints and detects a session cookie", () => {
    const hints = readTopSlotHints(jar({ kulha_rt: "x", [HINT_COOKIES.booked]: "1", [HINT_COOKIES.introOff]: "1", [HINT_COOKIES.pickup]: "1" }));
    expect(hints).toMatchObject({ signedIn: true, booked: true, introOff: true, pickup: true });
    expect(readTopSlotHints(jar({}))).toMatchObject({ signedIn: false, booked: false, introOff: false, pickup: false });
  });
});

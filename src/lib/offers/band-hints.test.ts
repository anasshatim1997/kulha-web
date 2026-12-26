import { describe, expect, it } from "vitest";
import { hintReservesTicket, HINT_COOKIES, readBandHints } from "@/lib/offers/band-hints";

const jar = (values: Record<string, string>) => ({ get: (name: string) => (name in values ? { value: values[name] } : undefined) });

describe("readBandHints", () => {
  it("only reserves the ticket's place for a signed-in person whose last visit had a pickup coming", () => {
    expect(hintReservesTicket(readBandHints(jar({ kulha_rt: "x", [HINT_COOKIES.pickup]: "1" })))).toBe(true);
    expect(hintReservesTicket(readBandHints(jar({ [HINT_COOKIES.pickup]: "1" })))).toBe(false);
    expect(hintReservesTicket(readBandHints(jar({ kulha_rt: "x" })))).toBe(false);
    expect(readBandHints(jar({}))).toEqual({ signedIn: false, pickup: false });
  });
});

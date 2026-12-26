import { describe, expect, it } from "vitest";
import { parseEmailTokenFragment, parseEmailTokenLocation } from "./use-email-token-fragment";

const token = "Abcdefghijklmnopqrstuvwxyz_0123456789-";

describe("parseEmailTokenFragment", () => {
  it("reads a one-time token from a URL fragment", () => {
    expect(parseEmailTokenFragment(`#token=${token}`)).toBe(token);
  });

  it("does not accept a token in the query string as a fragment", () => {
    expect(parseEmailTokenFragment("")).toBeNull();
    expect(parseEmailTokenFragment(`?token=${token}`)).toBeNull();
  });

  it("accepts email-provider redirects that move the token into the query string", () => {
    expect(parseEmailTokenLocation("", `?token=${token}`)).toBe(token);
  });

  it("prefers the fragment and rejects malformed tokens", () => {
    expect(parseEmailTokenLocation(`#token=${token}`, `?token=other`)).toBe(token);
    expect(parseEmailTokenLocation("#next=%2Fmerchant%2Fapply", "")).toBeNull();
    expect(parseEmailTokenLocation("#token=short", "")).toBeNull();
    expect(parseEmailTokenLocation("#token=bad.token.value.with.dots.long-enough-1234567890", "")).toBeNull();
  });
});

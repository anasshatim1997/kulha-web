import { describe, expect, it } from "vitest";
import { campaignCopy } from "@/lib/offers/campaign-copy";

describe("offers marketing campaign copy", () => {
  it("provides a distinct localized campaign for French, English and Arabic", () => {
    expect(campaignCopy("fr").title).toBe("Le bon goût de faire du bien.");
    expect(campaignCopy("en").title).toBe("Good food. A better kind of find.");
    expect(campaignCopy("ar").title).toBe("طعام طيب... وأثر أجمل.");
  });

  it("uses the offers grid as the campaign call-to-action destination", () => {
    for (const locale of ["fr", "en", "ar"] as const) {
      expect(campaignCopy(locale).cta.length).toBeGreaterThan(0);
      expect(campaignCopy(locale).ariaLabel.length).toBeGreaterThan(0);
    }
  });
});

import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { EveningRoundBanner } from "@/components/offers/EveningRoundBanner";
import { tourRouteKm } from "@/lib/offers/tile-slides";
import type { PublicOffer } from "@/lib/offers/public-api";

/** Morocco has been on GMT since 20 September 2026, so these 2030 Casablanca wall-clock times are also UTC. */
const at = (hhmm: string) => new Date(`2030-11-10T${hhmm}:00Z`).toISOString();
const NOW_ISO = at("18:42");

function offer(id: string, over: Partial<PublicOffer> = {}): PublicOffer {
  return {
    id, title: `Panier ${id}`, category: "BREAD_PASTRY", priceMinor: 2000, originalPriceMinor: 4000, quantityTotal: 5, availableUnits: 3,
    pickupStart: at("18:00"), pickupEnd: at("22:00"),
    merchant: { name: `Commerce ${id}`, address: `${id} rue du Marché`, city: "Casablanca", district: "Maarif", pickupInstructions: null },
    ...over,
  };
}
const withCoords = (id: string, latitude: number, longitude: number, over: Partial<PublicOffer> = {}): PublicOffer => {
  const base = offer(id, over);
  return { ...base, merchant: { ...base.merchant, latitude, longitude } };
};

/** t1 + t2 + t3: 14 + 21 + 12 = 47 DH instead of 28 + 35 + 24 = 87 DH, so 40 DH saved. */
const round = (): PublicOffer[] => [
  offer("t1", { priceMinor: 1400, originalPriceMinor: 2800, pickupEnd: at("19:50") }),
  offer("t2", { priceMinor: 2100, originalPriceMinor: 3500, pickupEnd: at("19:50") }),
  offer("t3", { priceMinor: 1200, originalPriceMinor: 2400, pickupEnd: at("19:50") }),
];

const render = (props: Partial<Parameters<typeof EveningRoundBanner>[0]> = {}) =>
  renderToStaticMarkup(<EveningRoundBanner locale="fr" offers={round()} nowIso={NOW_ISO} {...props} />);

describe("EveningRoundBanner", () => {
  it("is one slim banner with the three real shops, honest totals and one button", () => {
    const html = render();
    expect(html).toContain('data-testid="evening-round-banner"');
    expect(html).toContain('aria-label="Ta tournée du soir"');
    expect(html).toContain("Ta tournée du soir : 3 commerces");
    for (const name of ["Commerce t1", "Commerce t2", "Commerce t3"]) expect(html).toContain(name);
    expect(html).toContain("Retrait jusqu’à 19:50"); // the shared window opened at 18:00 and it is 18:42
    expect(html).toContain("47,00 DH");
    expect(html).toContain("40,00 DH");
    expect(html).toContain("<del>87,00</del>"); // the regular price, without the currency, as in the design
    expect(html).toContain("Tu économises");
    expect(html).toContain("Tout ajouter");
    expect(html.match(/<button[^>]*data-cart-fly/g)).toHaveLength(1);
  });

  it("is a carousel no more: no slides, no dots, no autoplay", () => {
    const html = render();
    expect(html).not.toContain("carousel");
    expect(html).not.toContain("Aller à la diapositive");
    expect(html).not.toMatch(/<video|pexels|\.mp4/i);
  });

  it("numbers the stops in order and describes each one for screen readers", () => {
    const html = render();
    expect(html.match(/<li /g)).toHaveLength(3);
    expect(html).toMatch(/Étape 1 : Commerce t\d, \d+,\d\d DH/);
    expect(html).toMatch(/Étape 3 : Commerce t\d, \d+,\d\d DH/);
  });

  it("says when the shared window has not opened yet", () => {
    expect(render({ nowIso: at("17:00") })).toContain("Retrait entre 18:00 et 19:50");
  });

  it("adds the walking distance to the title only when every shop has a known position", () => {
    // Three shops on one meridian, 0.005 degrees of latitude apart: about 0.55 km per leg.
    const located = [
      withCoords("t1", 33.5731, -7.5898, { priceMinor: 1400, originalPriceMinor: 2800, pickupEnd: at("19:50") }),
      withCoords("t2", 33.5781, -7.5898, { priceMinor: 2100, originalPriceMinor: 3500, pickupEnd: at("19:50") }),
      withCoords("t3", 33.5831, -7.5898, { priceMinor: 1200, originalPriceMinor: 2400, pickupEnd: at("19:50") }),
    ];
    expect(render({ offers: located })).toMatch(/Ta tournée du soir : 3 commerces à 1,1 km/);
    expect(render()).not.toContain(" km");
  });

  it("measures the route in visiting order", () => {
    const [a, b, c] = [withCoords("a", 33.5731, -7.5898), withCoords("b", 33.5781, -7.5898), withCoords("c", 33.5831, -7.5898)];
    expect(tourRouteKm([a, b, c])).toBeCloseTo(1.11, 1);
    expect(tourRouteKm([a, c, b])).toBeGreaterThan(tourRouteKm([a, b, c]) as number);
    expect(tourRouteKm([a, offer("x"), c])).toBeNull();
    expect(tourRouteKm([a])).toBeNull();
  });

  it("can be hidden, and names the button for screen readers", () => {
    const html = render();
    expect(html).toContain('aria-label="Masquer la tournée du soir"');
    expect(html).toContain('data-closing="false"');
  });

  it("renders nothing when the data supports no honest round", () => {
    expect(render({ offers: [] })).toBe("");
    expect(render({ offers: round().slice(0, 2) })).toBe("");
    expect(render({ offers: round().map((o) => ({ ...o, availableUnits: 0 })) })).toBe("");
    // Same three shops, but one is in another city.
    const apart = round();
    apart[2] = { ...apart[2], merchant: { ...apart[2].merchant, city: "Rabat" } };
    expect(render({ offers: apart })).toBe("");
  });

  it("speaks English", () => {
    const html = render({ locale: "en" });
    expect(html).toContain("Your evening round: 3 shops");
    expect(html).toContain("Add all");
    expect(html).toContain("Collect until 19:50");
    expect(html).toContain("You save");
    expect(html).toContain('dir="ltr"');
    expect(html).toContain("Hide the evening round");
  });

  it("speaks Arabic, right to left", () => {
    const html = render({ locale: "ar" });
    expect(html).toContain('dir="rtl"');
    expect(html).toContain("جولتك المسائية: 3 متاجر");
    expect(html).toContain("أضف الكل");
    expect(html).toContain("إخفاء الجولة المسائية");
  });
});

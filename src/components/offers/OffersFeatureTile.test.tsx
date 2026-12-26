import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { OffersFeatureTile } from "@/components/offers/OffersFeatureTile";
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
const elsewhere = (name: string, city: string) => ({ name, address: `${name} rue`, city, district: null, pickupInstructions: null });

const offers = (): PublicOffer[] => [
  offer("t1", { priceMinor: 1400, originalPriceMinor: 2800, pickupEnd: at("19:50") }),
  offer("t2", { priceMinor: 2100, originalPriceMinor: 3500, pickupEnd: at("19:50") }),
  offer("t3", { priceMinor: 1200, originalPriceMinor: 2400, pickupEnd: at("19:50") }),
  offer("s1", { category: "SURPRISE_BASKET", priceMinor: 659, originalPriceMinor: 1157, merchant: elsewhere("Four Les Oudayas", "Fès") }),
  offer("d1", { priceMinor: 2119, originalPriceMinor: 3999, merchant: elsewhere("Boulangerie Les Oudayas", "Rabat") }),
];

const render = (props: Partial<Parameters<typeof OffersFeatureTile>[0]> = {}) =>
  renderToStaticMarkup(<OffersFeatureTile locale="fr" offers={offers()} nowIso={NOW_ISO} sortedByPickupEnd {...props} />);

describe("OffersFeatureTile", () => {
  it("is an accessible carousel with one slide per idea the data supports", () => {
    const html = render();
    expect(html).toContain('aria-roledescription="carousel"');
    expect(html).toContain('data-testid="offers-feature-tile"');
    expect(html).toContain('data-slides="4"');
    expect(html.match(/aria-roledescription="slide"/g)).toHaveLength(4);
    expect(html.match(/aria-label="Aller à la diapositive \d"/g)).toHaveLength(4);
    expect(html).toContain('aria-label="Mettre le défilement en pause"');
    expect(html.match(/data-active="true"/g)).toHaveLength(1);
    expect(html.match(/aria-hidden="true" ?[^>]*>/g)?.length ?? 0).toBeGreaterThanOrEqual(3);
  });

  it("slide 1, the evening round: three real shops, honest totals, one button", () => {
    const html = render();
    expect(html).toContain("3 commerces, une seule balade.");
    for (const name of ["Commerce t1", "Commerce t2", "Commerce t3"]) expect(html).toContain(name);
    expect(html).toContain("Retrait jusqu’à 19:50"); // the shared window opened at 18:00 and it is 18:42
    expect(html).toContain("Tout ajouter · 47,00 DH");
    expect(html).toContain("40,00 DH");
    expect(html).toContain("87,00 DH");
  });

  it("says when the shared window has not opened yet", () => {
    const html = render({ nowIso: at("17:00") });
    expect(html).toContain("Retrait entre 18:00 et 19:50");
  });

  it("slide 2, the surprise bag: the real basket, wearing the real logo", () => {
    const html = render();
    expect(html).toContain("Un panier surprise t’attend.");
    expect(html).toContain("6,59 DH");
    expect(html).toContain("11,57 DH");
    expect(html).toContain("-43%");
    expect(html).toContain("Four Les Oudayas");
    expect(html).toContain('src="/icons/icon-512.png"');
    expect(html).toMatch(/href="[^"]*s1[^"]*"/);
  });

  it("slide 3, the hour: the live clock and the number of baskets that really end before the deadline", () => {
    const html = render();
    expect(html).toContain("Ce soir, ça part vite.");
    expect(html).toContain("L’heure Kulha");
    expect(html).toMatch(/>18<[^>]*>:<\/span>42</);
    expect(html).toContain(">9<");
    expect(html).toContain("paniers se terminent avant 20:00");
    expect(html).toContain(">18:00<");
    expect(html).toContain('href="#offers-baskets-start"');
  });

  it("slide 4, the deal: the biggest saving in DH, with the normal add-to-basket button", () => {
    const html = render();
    expect(html).toContain("Le bon plan du moment");
    expect(html).toContain("18,80 DH économisés sur un seul panier.");
    expect(html).toContain("Ajouter · 21,19 DH");
    expect(html).toContain("-47%");
    expect(html).toContain("Boulangerie Les Oudayas");
  });

  it("never ships stock footage or a video", () => {
    const html = render();
    expect(html).not.toMatch(/<video|pexels|\.mp4/i);
  });

  it("leaves out the ending-soon slide unless the page really is sorted by soonest end", () => {
    const html = render({ sortedByPickupEnd: false });
    expect(html).toContain('data-slides="3"');
    expect(html).not.toContain("L’heure Kulha");
  });

  it("speaks English", () => {
    const html = render({ locale: "en" });
    expect(html).toContain("3 shops, one walk.");
    expect(html).toContain("A surprise basket is waiting.");
    expect(html).toContain("Tonight, they go fast.");
    expect(html).toContain("Deal of the moment");
    expect(html).toContain("Go to slide 1");
    expect(html).toContain('dir="ltr"');
  });

  it("speaks Arabic, right to left", () => {
    const html = render({ locale: "ar" });
    expect(html).toContain('dir="rtl"');
    expect(html).toContain("3 متاجر، جولة واحدة.");
    expect(html).toContain("سلة مفاجأة بانتظارك.");
    expect(html).toContain("هذا المساء، تنفد بسرعة.");
    expect(html).toContain("أفضل عرض الآن");
    expect(html).toContain("-47٪");
    expect(html).toContain("الانتقال إلى الشريحة 1");
  });

  it("with a single slide there is nothing to rotate: no dots, no pause button", () => {
    const html = render({ offers: [offer("only", { priceMinor: 2119, originalPriceMinor: 3999 })] });
    expect(html).toContain('data-slides="1"');
    expect(html).toContain("Le bon plan du moment");
    expect(html).not.toContain("Aller à la diapositive");
    expect(html).not.toContain("Mettre le défilement en pause");
  });

  it("falls back to a plain brand message, never to footage, when the data supports no slide", () => {
    const html = render({ offers: [] });
    expect(html).toContain('data-slides="0"');
    expect(html).toContain("La bonne affaire du quartier mérite une seconde chance.");
    expect(html).toContain('href="#offers-baskets-start"');
    expect(html).not.toContain("Aller à la diapositive");
    expect(html).not.toMatch(/<video|pexels/i);
  });

  it("does not promote sold-out baskets", () => {
    const soldOut = offers().map((o) => ({ ...o, availableUnits: 0 }));
    expect(render({ offers: soldOut })).toContain('data-slides="0"');
  });
});

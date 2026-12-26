import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { PickupStrip } from "@/components/offers/PickupStrip";
import { FirstBasketIntro } from "@/components/offers/FirstBasketIntro";
import { TopSlotSkeleton } from "@/components/offers/OffersTopSlotSkeleton";
import { pickupInstants, type ActiveReservation } from "@/lib/reservations/pickup-phase";
import type { Reservation } from "@/lib/reservations/types";

vi.mock("next/navigation", () => ({ usePathname: () => "/offers", useRouter: () => ({ push: vi.fn() }) }));

const reservation: Reservation = {
  reference: "KUL-77", offerId: "o1", offerTitle: "Panier mixte", offerCategory: "SURPRISE_BASKET", merchantId: "m1", merchantName: "Boulangerie Tangerine",
  merchantAddress: "12 rue du Marché", merchantCity: "Casablanca", merchantPickupInstructions: null,
  pickupStart: "2030-01-01T10:00:00Z", pickupEnd: "2030-01-01T13:00:00Z", pickupCode: "A1B2C3", pickupQrPayload: null,
  quantity: 1, unitPriceMinor: 2500, totalPriceMinor: 2500, currency: "MAD", status: "CONFIRMED", statusLabel: "Confirmed",
  classification: "UPCOMING", canCancel: true, pickupInstructions: "", createdAt: "2029-12-31T10:00:00Z",
};
const item: ActiveReservation = { reservation, instants: pickupInstants(reservation)! };
const at = (iso: string) => Date.parse(iso);

describe("PickupStrip", () => {
  it("waits calmly before the window opens, with a whole-unit countdown and the two useful actions", () => {
    const html = renderToStaticMarkup(<PickupStrip locale="fr" item={item} more={0} initialNow={at("2030-01-01T06:40:00Z")} fresh={false} />);
    expect(html).toContain('data-phase="upcoming"');
    expect(html).toContain("Ton retrait ouvre dans");
    expect(html).toContain("3 h 20 min");
    expect(html).toContain("Boulangerie Tangerine");
    expect(html).toContain("Itinéraire");
    expect(html).toContain("Mon code");
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).not.toContain("A1B2C3");
  });

  it("says go now while the window is open", () => {
    const html = renderToStaticMarkup(<PickupStrip locale="en" item={item} more={0} initialNow={at("2030-01-01T11:40:00Z")} fresh={false} />);
    expect(html).toContain('data-phase="open"');
    expect(html).toContain("Ready to collect, time left");
    expect(html).toContain("1 h 20 min");
  });

  it("turns urgent only in the last 30 minutes and counts seconds in the last five", () => {
    const closing = renderToStaticMarkup(<PickupStrip locale="fr" item={item} more={0} initialNow={at("2030-01-01T12:35:00Z")} fresh={false} />);
    expect(closing).toContain('data-phase="closing"');
    expect(closing).toContain("Dernière chance");
    expect(closing).toContain("25 min");
    const last = renderToStaticMarkup(<PickupStrip locale="fr" item={item} more={0} initialNow={at("2030-01-01T12:55:51Z")} fresh={false} />);
    expect(last).toContain("4:09");
  });

  it("renders nothing once the window is over", () => {
    expect(renderToStaticMarkup(<PickupStrip locale="fr" item={item} more={0} initialNow={at("2030-01-01T13:00:01Z")} fresh={false} />)).toBe("");
  });

  it("links to other pending reservations and stays RTL friendly in Arabic", () => {
    const html = renderToStaticMarkup(<PickupStrip locale="ar" item={item} more={2} initialNow={at("2030-01-01T06:40:00Z")} fresh={false} />);
    expect(html).toContain("يفتح استلامك خلال");
    expect(html).toContain("+2 حجوزات أخرى");
    expect(html).toContain('href="/ar/reservations"');
    expect(html).toContain('<bdi dir="ltr"');
  });
});

describe("FirstBasketIntro", () => {
  const stats = { total: 115, maxDiscountPct: 64, maxSavingMinor: 4861 };
  const noop = () => {};

  it("variant A leads with the three steps and one live number", () => {
    const html = renderToStaticMarkup(<FirstBasketIntro locale="fr" stats={stats} variant="A" fresh={false} onDismiss={noop} />);
    expect(html).toContain("Sauve un panier en 3 étapes");
    expect(html).toContain("jusqu’à");
    expect(html).toContain("-64%");
    expect(html).toContain("115 paniers à petit prix");
    expect(html).toContain('href="#kulha-offers-results"');
    expect(html).toContain('href="/how-it-works"');
    expect(html).toContain("Passe au commerce dans ton créneau");
  });

  it("variant B leads with the saving and compacts the steps", () => {
    const html = renderToStaticMarkup(<FirstBasketIntro locale="en" stats={stats} variant="B" fresh={false} onDismiss={noop} />);
    expect(html).not.toContain("3 steps");
    expect(html).toContain("off baskets saved from waste");
    expect(html).toContain("-64%");
    expect(html).toContain('href="/en/how-it-works"');
  });

  it("falls back to the saving in dirhams, then to plain copy, never to an invented figure", () => {
    const saving = renderToStaticMarkup(<FirstBasketIntro locale="fr" stats={{ total: 3, maxDiscountPct: null, maxSavingMinor: 1500 }} variant="B" fresh={false} onDismiss={noop} />);
    expect(saving).toContain("Économise jusqu’à");
    expect(saving).toContain("15 DH");
    const plain = renderToStaticMarkup(<FirstBasketIntro locale="fr" stats={{ total: 1, maxDiscountPct: null, maxSavingMinor: null }} variant="B" fresh={false} onDismiss={noop} />);
    expect(plain).toContain("Des paniers à petit prix, sauvés du gaspillage");
    expect(plain).toContain("1 panier disponible");
    expect(plain).not.toMatch(/-\d+%/);
  });

  it("can be dismissed with an accessible button", () => {
    const html = renderToStaticMarkup(<FirstBasketIntro locale="fr" stats={stats} variant="A" fresh={false} onDismiss={noop} />);
    expect(html).toContain('aria-label="Fermer"');
  });
});

describe("TopSlotSkeleton", () => {
  it("announces loading and exposes which shape it reserves", () => {
    expect(renderToStaticMarkup(<TopSlotSkeleton kind="pickup" locale="fr" />)).toContain('data-slot="pending"');
    expect(renderToStaticMarkup(<TopSlotSkeleton kind="intro" locale="ar" />)).toContain('role="status"');
  });
});

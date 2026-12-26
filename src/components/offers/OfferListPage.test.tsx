import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { OfferListPage } from "@/components/offers/OfferListPage";
import { DEFAULT_BAND_HINTS } from "@/lib/offers/band-hints";

const { listPublicOffersMock, routerPushMock } = vi.hoisted(() => ({ listPublicOffersMock: vi.fn(), routerPushMock: vi.fn() }));

vi.mock("@/lib/offers/public-api", () => ({ listPublicOffers: listPublicOffersMock }));
vi.mock("@/components/session/SessionProvider", () => ({
  useSession: () => ({ state: { status: "anonymous" }, reload: vi.fn(), signOut: vi.fn() }),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: routerPushMock }),
  usePathname: () => "/en/offers",
  useSearchParams: () => new URLSearchParams(),
}));

const availableOffer = {
  id: "a1a1a1a1-a1a1-41a1-81a1-a1a1a1a1a1a1",
  title: "Pain et viennoiseries du jour",
  category: "BREAD_PASTRY",
  priceMinor: 1250,
  originalPriceMinor: 2500,
  quantityTotal: 5,
  availableUnits: 3,
  pickupStart: "2030-11-10T14:00:00Z",
  pickupEnd: "2030-11-10T16:00:00Z",
  distanceKm: 0.8,
  imageUrl: "https://images.example.test/basket.jpg",
  merchant: { name: "Boulangerie du quartier", address: "12 rue du Marché", city: "Casablanca", district: "Maarif", pickupInstructions: null },
};
const soldOutOffer = { ...availableOffer, id: "sold-out", title: "Panier déjà épuisé", availableUnits: 0 };
const anotherOffer = { ...availableOffer, id: "another", title: "Fruits et légumes frais", merchant: { ...availableOffer.merchant, name: "Marché du centre" } };
const thirdOffer = { ...availableOffer, id: "third", title: "Repas du jour", merchant: { ...availableOffer.merchant, name: "Cuisine du quartier" } };
const offerPage = { items: [availableOffer], page: 0, size: 16, total: 1 };

describe("offers marketplace page", () => {
  beforeEach(() => {
    listPublicOffersMock.mockReset();
    listPublicOffersMock.mockImplementation(async () => offerPage);
  });

  it("makes the live shopping experience the primary content in French, English and Arabic", async () => {
    for (const locale of ["fr", "en", "ar"] as const) {
      const html = renderToStaticMarkup(await OfferListPage({ locale, params: {} }));
      expect(html).toContain(`lang="${locale}"`);
      expect(html).toContain(`dir="${locale === "ar" ? "rtl" : "ltr"}"`);
      expect(html).toContain('id="offers-search"');
      expect(html).toContain('id="kulha-offers-results"');
      expect(html).toContain("Pain et viennoiseries du jour");
      expect(html).toContain("Boulangerie du quartier");
      expect(html).not.toContain("Le bon goût de faire du bien.");
      expect(html).not.toContain("Discover something worth saving");
      expect(html).not.toContain("kulha-story-discover");
    }
  });

  it("shows the evening round banner above the grid, built from real baskets, without hiding any basket", async () => {
    listPublicOffersMock.mockResolvedValue({ items: [availableOffer, anotherOffer, thirdOffer], page: 0, size: 16, total: 3 });
    const html = renderToStaticMarkup(await OfferListPage({ locale: "fr", params: {} }));
    expect(html).toContain('data-testid="evening-round-banner"');
    // The old green carousel tile is gone: the round now lives in the slim banner above the grid.
    expect(html).not.toContain('data-testid="offers-feature-tile"');
    expect(html).not.toContain('aria-roledescription="carousel"');
    // Three different shops of one district with one shared pickup window: the evening round, with real totals.
    expect(html).toContain("Ta tournée du soir : 3 commerces");
    expect(html).toContain("Tout ajouter");
    expect(html).toContain("37,50 DH");
    expect(html.indexOf('data-testid="evening-round-banner"')).toBeLessThan(html.indexOf("Pain et viennoiseries du jour"));
    expect(html).not.toMatch(/<video|pexels|\.mp4/i);
    expect(html).not.toContain("kulha-video-only-story");
    // The grid is untouched: every basket is still there, and the first one is an anchor to scroll to.
    expect(html).toContain("offers-baskets-start");
    expect(html).toContain("Pain et viennoiseries du jour");
    expect(html).toContain("Fruits et légumes frais");
    expect(html).toContain("Repas du jour");
    expect(html).toContain("12,50 DH");
    expect(html).toContain("25,00 DH");
    expect(html).toContain("Tu économises");
    expect(html).toContain("Boulangerie du quartier");
  });

  it("leaves the banner out while filters are active, and when no round is possible", async () => {
    listPublicOffersMock.mockResolvedValue({ items: [availableOffer, anotherOffer, thirdOffer], page: 0, size: 16, total: 3 });
    const filtered = renderToStaticMarkup(await OfferListPage({ locale: "fr", params: { q: "pain" } }));
    expect(filtered).not.toContain('data-testid="evening-round-banner"');
    listPublicOffersMock.mockResolvedValue({ items: [availableOffer, anotherOffer, { ...thirdOffer, merchant: { ...thirdOffer.merchant, city: "Rabat" } }], page: 0, size: 16, total: 3 });
    const noRound = renderToStaticMarkup(await OfferListPage({ locale: "fr", params: {} }));
    expect(noRound).not.toContain('data-testid="evening-round-banner"');
    expect(noRound).toContain("Pain et viennoiseries du jour");
  });

  it("makes only the documented marketplace request", async () => {
    await OfferListPage({ locale: "en", params: {} });
    expect(listPublicOffersMock).toHaveBeenCalledTimes(1);
    expect(listPublicOffersMock.mock.calls[0][0]).toMatchObject({ page: "0", size: "16" });
  });

  it("keeps the marketplace controls visible while filters are active", async () => {
    for (const params of [{ category: "BREAD_PASTRY" }, { q: "pain" }, { maxPriceMinor: "3000" }, { city: "Casablanca" }]) {
      const html = renderToStaticMarkup(await OfferListPage({ locale: "fr", params }));
      expect(html, JSON.stringify(params)).toContain('id="offers-search"');
      expect(html).toContain("Carte");
      expect(html).not.toContain("KULHA! — EN MAGASIN, TOUT SIMPLEMENT");
      expect(html).not.toContain("Le bon goût de faire du bien.");
    }
  });

  it("shows actual ending-soon offers without repeating them in the main grid", async () => {
    const soon = (id: string, title: string, minutes: number) => ({
      ...availableOffer, id, title,
      pickupStart: new Date(Date.now() - 30 * 60_000).toISOString(),
      pickupEnd: new Date(Date.now() + minutes * 60_000).toISOString(),
    });
    const items = [soon("e1", "Panier fin de soirée", 50), soon("e2", "Pâtisserie du jour", 70), availableOffer, anotherOffer, thirdOffer];
    listPublicOffersMock.mockResolvedValue({ items, page: 0, size: 16, total: items.length });
    const html = renderToStaticMarkup(await OfferListPage({ locale: "fr", params: {} }));
    expect(html).toContain("Dernières minutes");
    expect(html).toContain("Se termine bientôt");
    expect(html).toContain("Se termine dans");
    // One card each: count headings, because a title also appears in its photo's alt text.
    expect(html.split(">Panier fin de soirée</bdi></a></h3>").length - 1).toBe(1);
    expect(html.split(">Pâtisserie du jour</bdi></a></h3>").length - 1).toBe(1);
    expect(html).toContain("Tous les paniers");
  });

  it("does not show the ending section for fewer than two ending baskets", async () => {
    const one = { ...availableOffer, id: "e1", pickupStart: new Date(Date.now() - 60_000).toISOString(), pickupEnd: new Date(Date.now() + 40 * 60_000).toISOString() };
    listPublicOffersMock.mockResolvedValue({ items: [one, anotherOffer], page: 0, size: 16, total: 2 });
    const html = renderToStaticMarkup(await OfferListPage({ locale: "fr", params: {} }));
    expect(html).not.toContain("Dernières minutes");
  });

  it("retains the customer's own pickup reminder only when the prior session hints at one", async () => {
    const html = renderToStaticMarkup(await OfferListPage({ locale: "fr", params: {}, hints: { ...DEFAULT_BAND_HINTS, signedIn: true, pickup: true } }));
    expect(html).toContain('data-reservation-reminder="true"');
    const without = renderToStaticMarkup(await OfferListPage({ locale: "fr", params: {} }));
    expect(without).not.toContain('data-reservation-reminder="true"');
  });

  it("keeps pickup, category, location and list/map controls available", async () => {
    const html = renderToStaticMarkup(await OfferListPage({ locale: "fr", params: { q: "msemen" } }));
    expect(html).toContain('id="offers-search"');
    expect(html).toContain("msemen");
    expect(html).toContain("Près de moi");
    expect(html).toContain("Maintenant");
    expect(html).toContain("Ce soir");
    expect(html).toContain("Demain");
    expect(html).toContain("Carte");
    expect(html).toContain('aria-label="Explorez par catégorie"');
  });

  it("sorts API sold-out baskets after available baskets", async () => {
    listPublicOffersMock.mockResolvedValue({ ...offerPage, items: [soldOutOffer, availableOffer], total: 2 });
    const html = renderToStaticMarkup(await OfferListPage({ locale: "en", params: { availableOnly: "false" } }));
    expect(html.indexOf("Pain et viennoiseries du jour")).toBeLessThan(html.indexOf("Panier déjà épuisé"));
    expect(html).toContain("Sold out");
  });

  it("renders real API prices, savings, pickup details and location", async () => {
    const html = renderToStaticMarkup(await OfferListPage({ locale: "fr", params: {} }));
    expect(html).toContain("12,50 DH");
    expect(html).toContain("25,00 DH");
    expect(html).toContain("Tu économises");
    expect(html).toContain("800 m");
    expect(html).toContain("Retrait");
  });

  it("shows a clean empty state when the API has no offers", async () => {
    listPublicOffersMock.mockResolvedValue({ items: [], page: 0, size: 16, total: 0 });
    const html = renderToStaticMarkup(await OfferListPage({ locale: "fr", params: {} }));
    expect(html).toContain("Aucun panier à afficher pour le moment");
    expect(html).not.toContain("Il en reste");
  });

  it("preserves active search filters when the public-offers API fails", async () => {
    listPublicOffersMock.mockImplementation(() => { throw new Error("private upstream error"); });
    const html = renderToStaticMarkup(await OfferListPage({ locale: "en", params: { city: "Casablanca", q: "bread", page: "3" } }));
    expect(html).toContain('role="alert"');
    expect(html).toContain("Baskets are unavailable");
    expect(html).toContain('action="/en/offers"');
    expect(html).toContain('name="city" value="Casablanca"');
    expect(html).toContain('name="q" value="bread"');
    expect(html).toContain('name="page" value="0"');
    expect(html).not.toContain("private upstream error");
  });
});

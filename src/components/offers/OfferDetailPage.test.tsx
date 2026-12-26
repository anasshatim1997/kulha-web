import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { OfferDetailPage } from "@/components/offers/OfferDetailPage";

const { getPublicOfferMock, listPublicOffersMock } = vi.hoisted(() => ({ getPublicOfferMock: vi.fn(), listPublicOffersMock: vi.fn() }));

vi.mock("@/lib/offers/public-api", () => ({ getPublicOffer: getPublicOfferMock, listPublicOffers: listPublicOffersMock }));

const detail = {
  id: "offer-123",
  title: "سلة خبز",
  category: "BREAD_PASTRY",
  priceMinor: 1250,
  originalPriceMinor: 5000,
  quantityTotal: 2,
  availableUnits: 2,
  pickupStart: "2030-11-10T14:00:00Z",
  pickupEnd: "2030-11-10T16:00:00Z",
  merchant: { name: "مخبزة الحي", address: "شارع السوق", city: "الدار البيضاء", district: "المعاريف", pickupInstructions: null },
  description: "خبز طازج من فائض اليوم.",
  allergensStatus: "UNKNOWN",
  allergens: [],
  foodNotes: null,
};

const other = (id: string, title: string, extra: Record<string, unknown> = {}) => ({
  id, title, category: "PREPARED_MEALS", priceMinor: 4000, originalPriceMinor: 11000, quantityTotal: 4, availableUnits: 3,
  pickupStart: "2030-11-10T18:00:00Z", pickupEnd: "2030-11-10T20:00:00Z", distanceKm: null,
  merchant: { name: `Shop ${id}`, address: "1 rue", city: "Casablanca", district: "Maarif", pickupInstructions: null }, ...extra,
});

describe("public offer detail page", () => {
  beforeEach(() => {
    getPublicOfferMock.mockReset();
    listPublicOffersMock.mockReset();
    listPublicOffersMock.mockResolvedValue({ items: [], page: 0, size: 10, total: 0 });
  });

  it("renders the localized RTL detail route with the designed sections and real values only", async () => {
    getPublicOfferMock.mockResolvedValueOnce(detail);
    const html = renderToStaticMarkup(await OfferDetailPage({ locale: "ar", id: "offer-123" }));

    expect(html).toContain('lang="ar"');
    expect(html).toContain('dir="rtl"');
    expect(html).toContain("سعر السلة كاملة");
    expect(html).toContain("شارك عبر واتساب");
    expect(html).toContain("كيف تعمل");
    expect(html).toContain("للعلم");
    expect(html).toContain("أين تستلم");
    expect(html).toContain("لم يقدّم المتجر هذه المعلومات");
    expect(html).toContain("−75%");
    expect(html).toContain('id="pickup-map"');
    expect(html).toContain('src="https://maps.google.com/maps?output=embed&amp;q=');
    expect(html).toContain('href="https://www.google.com/maps/search/?api=1&amp;query=');
    expect(html).toContain("افتح الاتجاهات");
    expect(html).not.toContain("/offers/map?offerId=");
    expect(html).toContain('href="/ar/reservations/checkout/offer-123"');
    expect(html).toContain("احجز هذه السلة فقط");
    expect(html).toContain("https://wa.me/?text=");
    expect(html.toLowerCase()).not.toContain("halal");
    // No location was shared, so no distance or walking time may appear.
    expect(html).not.toMatch(/min à pied|min walk|د مشياً/);
  });

  it("shows the live countdown card, the saving and the add-to-basket action", async () => {
    getPublicOfferMock.mockResolvedValueOnce({ ...detail, title: "Pains du jour", pickupStart: new Date(Date.now() - 3_600_000).toISOString(), pickupEnd: new Date(Date.now() + 38 * 60_000).toISOString() });
    const html = renderToStaticMarkup(await OfferDetailPage({ locale: "fr", id: "offer-123" }));
    expect(html).toContain("Se termine dans");
    expect(html).toMatch(/Se termine dans <bdi[^>]*>(37|38) min<\/bdi>/);
    expect(html).toContain("Tu économises");
    expect(html).toContain("Point de retrait");
    expect(html).toContain("Ouvrir l’itinéraire");
    expect(html).toContain("Ajouter au panier");
    expect(html).toContain("Réserver seulement ce panier");
    expect(html).toContain("Rien n’est réservé avant ta confirmation.");
  });

  it("offers other baskets, never the current one, as a grid on desktop and a rail on phones", async () => {
    getPublicOfferMock.mockResolvedValueOnce({ ...detail, title: "Pains du jour" });
    listPublicOffersMock.mockResolvedValue({
      items: [other("offer-123", "Le même panier"), other("o2", "Plat du soir"), other("o3", "Tajine à emporter"), other("o4", "Panier épuisé", { availableUnits: 0 })],
      page: 0, size: 10, total: 4,
    });
    const html = renderToStaticMarkup(await OfferDetailPage({ locale: "fr", id: "offer-123" }));
    expect(html).toContain("D’autres paniers du moment");
    expect(html).not.toContain("Le même panier");
    expect(html).not.toContain("Panier épuisé");
    // Once as a full card (desktop grid) and once as a compact card (phone rail).
    expect(html.split("Plat du soir").length - 1).toBe(2);
    expect(html.split("Tajine à emporter").length - 1).toBe(2);
    expect(html).toContain('href="/offers/o2"');
  });

  it("keeps the page usable when the other-baskets call fails", async () => {
    getPublicOfferMock.mockResolvedValueOnce({ ...detail, title: "Pains du jour" });
    listPublicOffersMock.mockRejectedValue(new Error("down"));
    const html = renderToStaticMarkup(await OfferDetailPage({ locale: "fr", id: "offer-123" }));
    expect(html).toContain("Pains du jour");
    expect(html).not.toContain("D’autres paniers du moment");
  });

  it("closes the sale on a sold-out basket instead of offering to reserve it", async () => {
    getPublicOfferMock.mockResolvedValueOnce({ ...detail, title: "Pains du jour", availableUnits: 0 });
    const html = renderToStaticMarkup(await OfferDetailPage({ locale: "fr", id: "offer-123" }));
    expect(html).toContain("Épuisé");
    expect(html).toContain(">0</bdi>");
    expect(html).not.toContain("Réserver seulement ce panier");
    expect(html).not.toContain("Ajouter au panier");
    expect(html).not.toContain("Se termine dans");
  });

  it("uses the shop photo when there is one, and the category illustration otherwise", async () => {
    getPublicOfferMock.mockResolvedValueOnce({ ...detail, title: "Pains du jour", imageUrl: "https://cdn.example/pain.jpg" });
    expect(renderToStaticMarkup(await OfferDetailPage({ locale: "fr", id: "offer-123" }))).toContain("cdn.example/pain.jpg");
    getPublicOfferMock.mockResolvedValueOnce({ ...detail, title: "Pains du jour" });
    const art = renderToStaticMarkup(await OfferDetailPage({ locale: "fr", id: "offer-123" }));
    expect(art).not.toContain("<img");
    expect(art).toContain('viewBox="0 0 676 460"');
  });

  it("renders a localized unavailable state instead of exposing upstream errors", async () => {
    getPublicOfferMock.mockRejectedValueOnce(new Error("private backend stack"));

    const html = renderToStaticMarkup(await OfferDetailPage({ locale: "en", id: "missing-offer" }));

    expect(html).toContain("This basket is no longer available.");
    expect(html).toContain("Back to baskets");
    expect(html).not.toContain("private backend stack");
  });
});

import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { PublicOffer, PublicOfferPage } from "@/lib/offers/public-api";

const { listMock } = vi.hoisted(() => ({ listMock: vi.fn<() => Promise<PublicOfferPage>>() }));
vi.mock("@/lib/offers/public-api", () => ({ listPublicOffers: listMock }));
// The landing navigation reads the session; the root layout provides it in the app.
vi.mock("@/components/session/SessionProvider", () => ({ useSession: () => ({ state: { status: "anonymous" } }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/" }));
// Async server components cannot be rendered by renderToStaticMarkup; LiveOffers has its own tests below.
vi.mock("@/components/landing/LiveOffers", () => ({ LiveOffers: () => <div data-testid="live-offers" /> }));

import { LandingPage } from "@/components/landing/LandingPage";
import { siteCopy, type SiteLocale } from "@/lib/i18n/site-copy";
import liveOffersStyles from "@/components/landing/live-offers.module.css";

const locales: SiteLocale[] = ["fr", "en", "ar"];
const heroOpening: Record<SiteLocale, string> = { fr: "Ne jetez", en: "Don’t", ar: "لا ترمِه." };
/** The one price allowed on the page: the hero tag, and only while it is labelled as an example. */
const EXAMPLE_TAG = /<del>60 DH<\/del><strong>30 DH<\/strong>(?:example|exemple|مثال)/g;
/** What React writes into markup for a given text (it escapes & < > " ' but leaves typographic quotes alone). */
const esc = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");

describe("LandingPage", () => {
  it.each(locales)("renders the full page structure in %s", (locale) => {
    const html = renderToStaticMarkup(<LandingPage locale={locale} />);
    // Exactly one h1, with the hero title.
    expect(html.match(/<h1[ >]/g)).toHaveLength(1);
    expect(html.match(/<h1[ >].*?<\/h1>/)?.[0]).toContain(esc(heroOpening[locale]));
    // Section anchors on the page; the navigation links to #how.
    for (const id of ["how", "discover-baskets", "shops", "faq"]) expect(html).toContain(`id="${id}"`);
    expect(html).toContain('data-testid="live-offers"');
  });

  it("keeps the load gate directly before the landing root, with the root not ready yet", () => {
    const html = renderToStaticMarkup(<LandingPage locale="fr" />);
    expect(html).toMatch(/class="landing-gate"[\s\S]*?<span hidden=""><\/span><div class="landing locale-fr[^"]*"[^>]*data-landing-root=""[^>]*data-landing-ready="false"/);
  });

  it("sets language and direction on the root", () => {
    const ar = renderToStaticMarkup(<LandingPage locale="ar" />);
    expect(ar).toMatch(/class="landing locale-ar[^"]*" dir="rtl" lang="ar-MA"/);
    const en = renderToStaticMarkup(<LandingPage locale="en" />);
    expect(en).toMatch(/dir="ltr" lang="en/);
  });

  it("localizes calls to action", () => {
    for (const [locale, prefix] of [["fr", ""], ["en", "/en"], ["ar", "/ar"]] as const) {
      const html = renderToStaticMarkup(<LandingPage locale={locale} />);
      expect(html).toContain(`action="${prefix}/offers"`);
      expect(html).toContain(`href="${prefix}/login"`);
      expect(html).toContain(`href="${prefix}/merchant/apply"`);
    }
  });

  it("links categories to the real offers filters", () => {
    const html = renderToStaticMarkup(<LandingPage locale="en" />);
    for (const category of ["BREAD_PASTRY", "PREPARED_MEALS", "FRUIT_VEG", "GROCERIES"]) {
      expect(html).toContain(`href="/en/offers?category=${category}"`);
    }
  });

  it("shows no sample data, fake prices or testimonials", () => {
    const html = renderToStaticMarkup(<LandingPage locale="fr" />);
    expect(html.match(EXAMPLE_TAG)).toHaveLength(1);
    expect(html.replace(EXAMPLE_TAG, "")).not.toMatch(/\d+\s?DH/);
    expect(html).not.toMatch(/exemple\)/i);
    expect(html).not.toMatch(/testimonial|témoignage/i);
  });

  it("renders the FAQ answers into the markup even while collapsed", () => {
    const html = renderToStaticMarkup(<LandingPage locale="en" />);
    for (const [question, answer] of siteCopy.en.faq.items) {
      expect(html).toContain(esc(question));
      expect(html).toContain(esc(answer));
    }
    expect(html).toContain('aria-expanded="true"');
  });
});

const offer: PublicOffer = {
  id: "a1a1a1a1-a1a1-41a1-81a1-a1a1a1a1a1a1",
  title: "Evening bread basket",
  category: "BREAD_PASTRY",
  priceMinor: 3000,
  originalPriceMinor: 6000,
  quantityTotal: 4,
  availableUnits: 3,
  pickupStart: "2026-11-10T14:00:00Z",
  pickupEnd: "2026-11-10T16:00:00Z",
  merchant: { name: "Local Bakery", address: "12 Market Street", city: "Casablanca", district: "Maarif", pickupInstructions: null },
};

describe("LiveOffers", () => {
  // Use the real implementation here (the mock above only applies to LandingPage).
  async function render(locale: SiteLocale) {
    const actual = await vi.importActual<typeof import("@/components/landing/LiveOffers")>("@/components/landing/LiveOffers");
    return renderToStaticMarkup(await actual.LiveOffers({ locale }));
  }

  it("renders the real offers with the shared offer card and a link to all baskets", async () => {
    listMock.mockResolvedValueOnce({ items: [offer], page: 0, size: 6, total: 1 });
    const html = await render("en");
    expect(html).toContain("Evening bread basket");
    expect(html).toContain(`href="/en/offers/${offer.id}"`);
    expect(html).toContain('href="/en/offers"');
    expect(html).toContain(`class="${liveOffersStyles.cards}"`);
    expect(html).not.toContain("kulha-offers-redesign");
  });

  it("asks the API for a small page", async () => {
    listMock.mockResolvedValueOnce({ items: [], page: 0, size: 6, total: 0 });
    await render("fr");
    expect(listMock).toHaveBeenLastCalledWith({ size: "6" });
  });

  it("shows the honest pilot message when no offer is published yet", async () => {
    listMock.mockResolvedValueOnce({ items: [], page: 0, size: 6, total: 0 });
    const html = await render("fr");
    expect(html).toContain(siteCopy.fr.trust.pilotTitle);
    expect(html).toContain('href="/register"');
    expect(html).not.toContain("kulha-offer-card");
  });

  it("shows a neutral retry state when the offers API fails", async () => {
    listMock.mockRejectedValueOnce(new Error("PUBLIC_OFFERS_503"));
    const html = await render("en");
    expect(html).toContain(esc("Baskets aren’t loading."));
    expect(html).toContain('href="/en/offers"');
  });

});

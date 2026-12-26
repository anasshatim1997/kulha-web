import { listPublicOffers, type OfferSearch, type PublicOffer } from "@/lib/offers/public-api";

/** A real offer used as an example inside a campaign slide. */
export type CampaignExample = {
  id: string;
  merchantName: string;
  title: string;
  imageUrl: string | null;
  priceMinor: number;
  originalPriceMinor: number | null;
};

/**
 * One banner slide = one reason to open the app, backed by live numbers:
 * `total` is the exact number of available baskets the API returns for that filter.
 */
export type BannerCampaign = {
  id: string;
  /** Set for category campaigns (clicking applies ?category=...). */
  category: string | null;
  /** Set for the price campaign (clicking applies ?maxPriceMinor=...). */
  maxPriceMinor: number | null;
  total: number;
  examples: CampaignExample[];
};

export const PRICE_CAP_MINOR = 3000; // 30 MAD
const CATEGORIES = ["SURPRISE_BASKET", "BREAD_PASTRY", "PREPARED_MEALS", "FRUIT_VEG", "GROCERIES"] as const;
const MIN_TOTAL = 2;

function discount(o: { priceMinor: number; originalPriceMinor: number | null }): number {
  if (o.originalPriceMinor === null || o.originalPriceMinor <= o.priceMinor) return 0;
  return Math.round(((o.originalPriceMinor - o.priceMinor) / o.originalPriceMinor) * 100);
}

/** Photos first, then the biggest discount; max 3 so the collage stays clean. */
function pickExamples(items: PublicOffer[], count = 3): CampaignExample[] {
  return items
    .filter((o) => o.availableUnits > 0)
    .map((o, index) => ({
      o,
      index,
      photo: o.imageUrl ? 1 : 0,
      off: discount({ priceMinor: o.priceMinor, originalPriceMinor: o.originalPriceMinor ?? null }),
    }))
    .sort((a, b) => b.photo - a.photo || b.off - a.off || a.index - b.index)
    .slice(0, count)
    .map(({ o }) => ({
      id: o.id,
      merchantName: o.merchant.name,
      title: o.title,
      imageUrl: o.imageUrl ?? null,
      priceMinor: o.priceMinor,
      originalPriceMinor: o.originalPriceMinor ?? null,
    }));
}

/**
 * One cheap API call per campaign (exact total + a few examples). A failing call just drops that slide.
 * Campaigns with the most baskets come first.
 */
export async function loadCampaigns(maxSlides = 5): Promise<BannerCampaign[]> {
  const base: OfferSearch = { page: "0", size: "8", sort: "pickup_end", availableOnly: "true" };
  const jobs: { id: string; category: string | null; maxPriceMinor: number | null; search: OfferSearch }[] = [
    { id: "under", category: null, maxPriceMinor: PRICE_CAP_MINOR, search: { ...base, maxPriceMinor: String(PRICE_CAP_MINOR) } },
    ...CATEGORIES.map((category) => ({ id: category, category, maxPriceMinor: null, search: { ...base, category } })),
  ];

  const settled = await Promise.all(jobs.map(async (job) => {
    try {
      const page = await listPublicOffers(job.search);
      return { job, page };
    } catch {
      return null;
    }
  }));

  return settled
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
    .map(({ job, page }) => ({
      id: job.id,
      category: job.category,
      maxPriceMinor: job.maxPriceMinor,
      total: page.total,
      examples: pickExamples(page.items),
    }))
    .filter((campaign) => campaign.examples.length > 0 && campaign.total >= MIN_TOTAL)
    .sort((a, b) => b.total - a.total)
    .slice(0, maxSlides);
}

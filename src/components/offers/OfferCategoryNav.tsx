import Link from "next/link";
import { Apple, Croissant, CupSoda, Gift, LayoutGrid, Package, ShoppingBasket, Soup, type LucideIcon } from "lucide-react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import type { OfferSearch } from "@/lib/offers/public-api";
import { offerCategories, publicOfferCopy } from "@/lib/offers/public-copy";
import { offerDesignCopy } from "@/lib/offers/design-copy";
import styles from "./OfferCategoryNav.module.css";

/** One small line icon per category, as in the marketplace design. Decorative: the label carries the meaning. */
const CATEGORY_ICONS: Record<string, LucideIcon> = {
    ALL: LayoutGrid,
    SURPRISE_BASKET: Gift,
    BREAD_PASTRY: Croissant,
    PREPARED_MEALS: Soup,
    GROCERIES: ShoppingBasket,
    FRUIT_VEG: Apple,
    DRINKS: CupSoda,
    OTHER: Package,
};

function offersPath(locale: SiteLocale): string {
    return locale === "fr" ? "/offers" : `/${locale}/offers`;
}

function categoryHref(locale: SiteLocale, search: OfferSearch, category?: string): string {
    const query = new URLSearchParams();
    for (const key of ["q", "maxPriceMinor", "pickupFrom", "pickupTo", "city", "district", "sort", "size"] as const) {
        const value = search[key];
        if (value) query.set(key, value);
    }
    if (category) query.set("category", category);
    if (search.availableOnly === "false") query.set("availableOnly", "false");
    query.set("page", "0");
    return `${offersPath(locale)}?${query.toString()}#kulha-offers-results`;
}

/** Category chips (All, Surprise, Bakery, …) with their icon, as in the marketplace design. */
export function OfferCategoryNav({ locale, search }: { locale: SiteLocale; search: OfferSearch }) {
    const t = publicOfferCopy(locale);
    const labels = offerDesignCopy(locale).categories;
    const ordered = ["SURPRISE_BASKET", ...offerCategories.filter((category) => category !== "SURPRISE_BASKET")] as (typeof offerCategories)[number][];

    return (
        <nav className={styles.nav} aria-label={t.categoriesTitle}>
            <Link href={categoryHref(locale, search)} aria-current={!search.category ? "page" : undefined}>
                <LayoutGrid size={17} strokeWidth={2.3} aria-hidden="true" />
                {labels.ALL}
            </Link>
            {ordered.map((category) => {
                const Icon = CATEGORY_ICONS[category] ?? Package;
                return (
                    <Link
                        key={category}
                        href={categoryHref(locale, search, category)}
                        aria-current={search.category === category ? "page" : undefined}
                    >
                        <Icon size={17} strokeWidth={2.3} aria-hidden="true" />
                        {labels[category as keyof typeof labels] ?? labels.OTHER}
                    </Link>
                );
            })}
        </nav>
    );
}

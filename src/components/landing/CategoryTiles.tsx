import { headings } from "@/lib/i18n/landing-headings";
import Image from "next/image";
import { siteCopy, type SiteLocale } from "@/lib/i18n/site-copy";
import { landingCopy } from "@/lib/i18n/landing-copy";
import { localePath } from "@/lib/navigation";
import { Reveal } from "@/components/landing/motion/Reveal";
import { SectionHead } from "@/components/landing/SectionHead";
import { TrackedLink } from "@/components/landing/TrackedLink";
import shared from "./shared.module.css";
import styles from "./category-tiles.module.css";

/** Image + API category for each tile. Order matches `siteCopy.categories.items` and `landingCopy.categories.tileLabels`. */
const TILES = [
  { src: "/landing/art-bakery.webp", category: "BREAD_PASTRY" },
  { src: "/landing/art-meals.webp", category: "PREPARED_MEALS" },
  { src: "/landing/art-produce.webp", category: "FRUIT_VEG" },
  { src: "/landing/art-grocery.webp", category: "GROCERIES" },
] as const;

export function CategoryTiles({ locale }: { locale: SiteLocale }) {
  const t = siteCopy[locale].categories;
  const l = landingCopy[locale].categories;
  return (
    <section className={`${shared.section} ${styles.section}`} aria-labelledby="categories-title">
      <div className={shared.wrap}>
        <SectionHead id="categories-title" title={headings[locale].categories} lead={t.lead} />
        <ul className={styles.grid}>
          {TILES.map((tile, i) => (
            <li key={tile.category}>
              <Reveal delay={i * 100} className={styles.cell}>
                <TrackedLink
                  href={`${localePath(locale, "/offers")}?category=${tile.category}`}
                  className={styles.tile}
                  event="landing_category_click"
                  params={{ placement: "category_tiles", label: tile.category, locale }}
                >
                  <Image src={tile.src} alt="" width={600} height={360} sizes="(max-width: 700px) 46vw, 290px" className={styles.art} />
                  <span className={styles.label}>{l.tileLabels[i]}</span>
                  <span className={styles.cta}>{l.cta}<b className={shared.arrow} aria-hidden="true">↗</b></span>
                </TrackedLink>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

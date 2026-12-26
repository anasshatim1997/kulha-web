import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Check, CircleAlert, Clock3, ExternalLink, MapPin, Package, QrCode, Share2, ShoppingBag } from "lucide-react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { formatMad, formatPickupWindow, roundMadMinor } from "@/lib/offers/format";
import { getMadDiscountPercent, getMadPriceDisplayParts } from "@/lib/offers/price-display";
import { offerCategoryLabel, publicOfferCopy } from "@/lib/offers/public-copy";
import type { PublicOffer, PublicOfferDetail } from "@/lib/offers/public-api";
import { merchantInitials } from "@/lib/offers/merchant-initials";
import { detailCopy } from "@/lib/offers/detail-copy";
import { formatDistance } from "@/lib/offers/design-copy";
import { walkingMinutes } from "@/lib/offers/band-data";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { cartItemFromOffer } from "@/lib/cart/cart-item";
import { OfferCard } from "@/components/offers/OfferCard";
import { OfferScene } from "@/components/offers/OfferScene";
import { EndsInCard } from "@/components/offers/EndsInCard";
import { RelatedRail } from "@/components/offers/RelatedRail";
import styles from "./offer-detail.module.css";

const TONE: Record<string, string> = {
  BREAD_PASTRY: "bread", PREPARED_MEALS: "meal", GROCERIES: "grocery", FRUIT_VEG: "produce", DRINKS: "drink", SURPRISE_BASKET: "surprise", OTHER: "grocery",
};

/**
 * The basket page: a stage, how pickup works, what to know, where to collect, and one sticky column to decide.
 * On phones the column becomes a sheet and the price moves into a bar that stays at the bottom.
 */
export function OfferDetail({ offer, locale, reserveHref, related = [] }: { offer: PublicOfferDetail; locale: SiteLocale; reserveHref?: string; related?: PublicOffer[] }) {
  const t = publicOfferCopy(locale);
  const x = detailCopy(locale);
  const offersPath = locale === "fr" ? "/offers" : `/${locale}/offers`;
  const allergensNotProvided = offer.allergensStatus === "UNKNOWN" || offer.allergens.length === 0;
  const soldOut = offer.availableUnits <= 0;
  const siteOrigin = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://kulha.ma").replace(/\/+$/, "");
  const shareUrl = `${siteOrigin}${offersPath}/${offer.id}`;
  const shareText = `${offer.title} · ${getMadPriceDisplayParts(offer.priceMinor, locale).full} · ${offer.merchant.name}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`;
  const mapQuery = [offer.merchant.name, offer.merchant.address, offer.merchant.district, offer.merchant.city, "Morocco"].filter(Boolean).join(", ");
  const embeddedMapUrl = `https://maps.google.com/maps?output=embed&q=${encodeURIComponent(mapQuery)}`;
  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;
  const hasOriginalPrice = offer.originalPriceMinor !== null && offer.originalPriceMinor > offer.priceMinor;
  const savingsMinor = hasOriginalPrice ? Math.max(0, roundMadMinor(offer.originalPriceMinor!) - roundMadMinor(offer.priceMinor)) : 0;
  const discountPercent = getMadDiscountPercent(offer.priceMinor, offer.originalPriceMinor) ?? 0;
  const pickup = offer.pickupStart && offer.pickupEnd ? formatPickupWindow(offer.pickupStart, offer.pickupEnd, locale) : t.notProvided;
  const address = [offer.merchant.address, offer.merchant.district, offer.merchant.city].filter(Boolean).join(", ");
  const area = offer.merchant.district ?? offer.merchant.city;
  const merchantLocation = [offer.merchant.district, offer.merchant.city].filter(Boolean).join(", ");
  const pickupDetail = [offer.merchant.address, offer.merchant.pickupInstructions].filter(Boolean).join(" · ") || address || t.notProvided;
  const checkoutHref = reserveHref ?? (locale === "fr" ? "/reservations/checkout/" + offer.id : `/${locale}/reservations/checkout/${offer.id}`);
  const category = offerCategoryLabel(locale, offer.category);
  const crumb = [offer.merchant.city, offer.merchant.district, category].filter(Boolean).join(x.crumbJoin);
  const distanceKm = (offer as { distanceKm?: number | null }).distanceKm ?? null;
  const distance = distanceKm !== null ? formatDistance(distanceKm, locale) : null;
  const price = getMadPriceDisplayParts(offer.priceMinor, locale);
  const priceNumber = price.fraction === "00" ? price.major : `${price.major},${price.fraction}`;
  const oldPrice = hasOriginalPrice ? getMadPriceDisplayParts(offer.originalPriceMinor as number, locale).full : null;
  const tone = TONE[offer.category] ?? "grocery";
  const hot = !soldOut && offer.availableUnits <= 5;
  const item = cartItemFromOffer(offer);
  const lowCount = soldOut
    ? <><bdi dir="auto">0</bdi> · {t.soldOut}</>
    : <bdi dir="auto">{x.baskets(offer.availableUnits)}</bdi>;

  const ends = !soldOut && offer.pickupStart && offer.pickupEnd
    ? <EndsInCard pickupStart={offer.pickupStart} pickupEnd={offer.pickupEnd} locale={locale} />
    : null;

  const shareIcon = <Share2 size={22} strokeWidth={2.3} aria-hidden="true" />;

  return (
    <article className={styles.page} lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
      <div className={styles.wrap}>
        <div className={styles.top2}>
          <Link href={offersPath} className={styles.back}><ArrowLeft size={18} strokeWidth={2.6} aria-hidden="true" className={styles.flip} /><span>{t.back}</span></Link>
          <span className={styles.crumb}><bdi dir="auto">{crumb}</bdi></span>
        </div>

        <div className={styles.dl}>
          <div className={`${styles.stage} ${styles[`tone-${tone}`]}`} aria-label={offer.title}>
            {offer.imageUrl
              ? <Image src={offer.imageUrl} alt={offer.title} fill priority unoptimized sizes="(max-width: 900px) 100vw, 700px" className={styles.photo} />
              : <OfferScene category={offer.category} />}
            <Link href={offersPath} className={`${styles.circ} ${styles.circL}`} aria-label={t.back}><ArrowLeft size={22} strokeWidth={2.6} aria-hidden="true" className={styles.flip} /></Link>
            <a className={`${styles.circ} ${styles.circR}`} href={whatsappUrl} target="_blank" rel="noopener noreferrer" aria-label={x.shareAria}>{shareIcon}</a>
            <span className={styles.chipc}>{category}</span>
            {hasOriginalPrice && discountPercent > 0 && <span className={styles.bigoff} aria-label={`−${discountPercent}%`}>−{discountPercent}%</span>}
            <span className={styles.when2}><span className={styles.ci} aria-hidden="true"><Clock3 size={18} strokeWidth={2.4} /></span><bdi dir="auto">{pickup}</bdi></span>
          </div>

          <aside className={styles.aside} aria-label={t.basketPrice}>
            <div className={styles.mer}>
              <span className={styles.mark} aria-hidden="true">{merchantInitials(offer.merchant.name)}</span>
              <div>
                <strong><bdi dir="auto">{offer.merchant.name}</bdi></strong>
                <span className={styles.l}><bdi dir="auto">{merchantLocation || offer.merchant.city}</bdi></span>
              </div>
              {distance && <span className={styles.dist}><MapPin size={15} strokeWidth={2.4} aria-hidden="true" /><bdi dir="ltr">{distance}</bdi></span>}
            </div>

            <div>
              <p className={styles.kick2}>{category}</p>
              <h1 className={styles.ttl}><bdi dir="auto">{offer.title}</bdi></h1>
            </div>
            <p className={styles.desc}><bdi dir="auto">{offer.description}</bdi></p>

            <div className={styles.facts}>
              <div className={styles.fact}>
                <span className={`${styles.fi} ${styles.fiBread}`}><Clock3 size={18} strokeWidth={2.4} aria-hidden="true" /></span>
                <div><small>{t.pickupWindowLabel}</small><b><bdi dir="auto">{pickup}</bdi></b></div>
              </div>
              <div className={`${styles.fact} ${hot || soldOut ? styles.hot : ""}`}>
                <span className={`${styles.fi} ${styles.fiMeal}`}><Package size={18} strokeWidth={2.4} aria-hidden="true" /></span>
                <div><small>{x.fact.left}</small><b>{lowCount}</b></div>
              </div>
              <div className={styles.fact}>
                <span className={`${styles.fi} ${styles.fiGrocery}`}><MapPin size={18} strokeWidth={2.4} aria-hidden="true" /></span>
                <div><small>{x.fact.area}</small><b><bdi dir="auto">{area}</bdi></b></div>
              </div>
            </div>

            {ends && <div className={styles.cdPhone}>{ends}</div>}

            <section className={styles.buy} aria-label={t.basketPrice}>
              <div className={styles.bt}>
                <div className={styles.bp}><span className={styles.lbl}>{t.basketPrice}</span><b>{priceNumber}<small>{price.currency}</small></b></div>
                <div className={styles.bo}>
                  {oldPrice && <del>{oldPrice}</del>}
                  {savingsMinor > 0 && <span className={styles.sv}><LeafIcon />{x.saving(formatMad(savingsMinor, locale))}</span>}
                </div>
              </div>
              {ends}
              <div className={styles.acts}>
                {soldOut
                  ? <span className={styles.soldBtn} aria-disabled="true">{t.soldOut}</span>
                  : <AddToCartButton item={item} locale={locale} variant="detail" />}
                <a className={styles.sq} href="#pickup-map" aria-label={x.mapSq} title={x.mapSq}><MapPin size={22} strokeWidth={2.3} aria-hidden="true" /></a>
                <a className={styles.sq} href={whatsappUrl} target="_blank" rel="noopener noreferrer" aria-label={t.shareWhatsApp} title={t.shareWhatsApp}>{shareIcon}</a>
              </div>
              {!soldOut && <Link className={styles.direct} href={checkoutHref}>{x.reserveOnly}</Link>}
              <p className={styles.note}><Check size={16} strokeWidth={2.8} aria-hidden="true" />{x.note}</p>
            </section>
          </aside>

          <section className={`${styles.sec} ${styles.how}`} aria-labelledby="how-title">
            <h2 id="how-title">{x.howTitle}</h2>
            <div className={styles.steps}>
              <div className={styles.step}><span className={styles.n} aria-hidden="true">1</span><span className={`${styles.ic} ${styles.fiBread}`}><ShoppingBag size={22} strokeWidth={2.3} aria-hidden="true" /></span><div><h3>{x.steps[0].title}</h3><p>{x.steps[0].text}</p></div></div>
              <div className={styles.step}><span className={styles.n} aria-hidden="true">2</span><span className={`${styles.ic} ${styles.fiGrocery}`}><QrCode size={22} strokeWidth={2.3} aria-hidden="true" /></span><div><h3>{x.steps[1].title}</h3><p>{x.steps[1].text}</p></div></div>
              <div className={styles.step}><span className={styles.n} aria-hidden="true">3</span><span className={`${styles.ic} ${styles.fiMeal}`}><MapPin size={22} strokeWidth={2.3} aria-hidden="true" /></span><div><h3>{x.steps[2].title}</h3><p>{x.steps[2].text(pickup)}</p></div></div>
            </div>
          </section>

          <section className={`${styles.sec} ${styles.knowSec}`} aria-labelledby="know-title">
            <h2 id="know-title">{x.knowTitle}</h2>
            <dl className={styles.know}>
              <div className={styles.r}><dt>{x.content}</dt><dd>{offer.foodNotes ? <bdi dir="auto">{offer.foodNotes}</bdi> : t.notProvided}</dd></div>
              <div className={styles.r}>
                <dt>{t.allergens}</dt>
                <dd>
                  {allergensNotProvided
                    ? <><span className={styles.unk}><CircleAlert size={14} strokeWidth={2.6} aria-hidden="true" />{t.notProvided}</span><small>{t.allergenUnknownNote}</small></>
                    : <ul className={styles.allergens}>{offer.allergens.map((value) => <li key={value}><bdi dir="auto">{value}</bdi></li>)}</ul>}
                </dd>
              </div>
              <div className={styles.r}><dt>{x.pickup}</dt><dd><bdi dir="auto">{pickupDetail}</bdi></dd></div>
            </dl>
          </section>

          <section className={`${styles.sec} ${styles.mapSec}`} id="pickup-map" aria-labelledby="map-title">
            <h2 id="map-title">{x.mapTitle}</h2>
            <div className={styles.mapc}>
              <div className={styles.mapVisual}>
                <iframe
                  className={styles.mapEmbed}
                  src={embeddedMapUrl}
                  title={x.mapAria(offer.merchant.name)}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
                <span className={styles.mapLegend}><MapPin size={15} strokeWidth={2.5} aria-hidden="true" />{x.mapPickup}</span>
              </div>
              <div className={styles.tx2}>
                <span className={styles.mapKicker}>{x.mapPickup}</span>
                <b><bdi dir="auto">{offer.merchant.name}</bdi></b>
                <span><bdi dir="auto">{address || t.notProvided}</bdi></span>
                {distanceKm !== null && distance && <span className={styles.mapDistance}><MapPin size={14} strokeWidth={2.4} aria-hidden="true" /><bdi dir="ltr">{x.walk(distance, walkingMinutes(distanceKm))}</bdi></span>}
                <a className={styles.go3} href={directionsUrl} target="_blank" rel="noopener noreferrer">
                  <span>{x.mapCta}</span>
                  <ExternalLink size={17} strokeWidth={2.4} aria-hidden="true" />
                </a>
              </div>
            </div>
          </section>
        </div>

        {related.length > 0 && (
          <section className={styles.more2} aria-labelledby="more-title">
            <p className={styles.kk}>{x.moreKicker}</p>
            <h2 className={styles.h2} id="more-title">{x.moreTitle}</h2>
            <div className={styles.relGrid}>
              {related.slice(0, 4).map((other, index) => <OfferCard key={other.id} offer={other} locale={locale} staggerIndex={index} />)}
            </div>
            <RelatedRail offers={related} locale={locale} />
          </section>
        )}
      </div>

      <div className={styles.bar}>
        <div className={styles.barPrice}>
          <small>{t.basketPrice}</small>
          <b>{priceNumber}<i>{price.currency}</i></b>
        </div>
        {soldOut
          ? <span className={styles.soldBtn} aria-disabled="true">{t.soldOut}</span>
          : <AddToCartButton item={item} locale={locale} variant="detail" className={styles.barBtn} />}
      </div>
    </article>
  );
}

function LeafIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 19c0-8 5-13 14-14 0 9-5 14-14 14Z" /><path d="M5 19c3-4 6-6 9-8" />
    </svg>
  );
}

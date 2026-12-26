"use client";

import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { MapPin, ShoppingBag, Smile, X } from "lucide-react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { localePath } from "@/lib/navigation";
import { formatMad } from "@/lib/offers/format";
import type { IntroStats, TopSlotVariant } from "@/lib/offers/top-slot";
import { topSlotCopy } from "@/lib/offers/top-slot-copy";
import { trackOffersEvent } from "@/lib/analytics/offers-events";
import styles from "./OffersTopSlot.module.css";

const STEP_ICONS = [ShoppingBag, MapPin, Smile] as const;
const NUMBER_TAGS: Record<SiteLocale, string> = { fr: "fr-MA", en: "en-MA", ar: "ar-MA" };

/** Fills {tokens} with nodes, so numbers can sit in their own <bdi> and keep their sign in RTL. */
function fill(template: string, values: Record<string, ReactNode>): ReactNode[] {
  return template.split(/(\{\w+\})/g).filter(Boolean).map((part, index) => {
    const key = /^\{(\w+)\}$/.exec(part)?.[1];
    return <Fragment key={index}>{key && key in values ? values[key] : part}</Fragment>;
  });
}

export function FirstBasketIntro({ locale, stats, variant, fresh, onDismiss }: {
  locale: SiteLocale;
  stats: IntroStats;
  variant: TopSlotVariant;
  fresh: boolean;
  onDismiss: () => void;
}) {
  const copy = topSlotCopy(locale);
  const formatCount = new Intl.NumberFormat(NUMBER_TAGS[locale], { useGrouping: false }).format(stats.total);
  const pctText = stats.maxDiscountPct === null ? null : locale === "ar" ? `-${stats.maxDiscountPct}٪` : `-${stats.maxDiscountPct}%`;
  const pct = pctText === null ? null : <bdi dir="ltr">{pctText}</bdi>;

  const title: ReactNode = variant === "A"
    ? copy.titleA
    : pct
      ? fill(copy.titleB, { pct })
      : stats.maxSavingMinor
        ? fill(copy.titleBSaving, { amount: <bdi dir="ltr">{formatMad(stats.maxSavingMinor, locale)}</bdi> })
        : copy.titleBPlain;

  const track = (name: "top_slot_cta_click" | "top_slot_secondary_click", target: string) =>
    trackOffersEvent(name, { state: "intro", variant, target, locale });

  return (
    <section className={styles.root} aria-labelledby="top-slot-title" data-slot="intro" data-variant={variant} data-fresh={fresh ? "true" : undefined}>
      <div className={styles.intro}>
        <div className={styles.copy}>
          <h2 id="top-slot-title" className={styles.title}>{title}</h2>
          <p className={styles.sub}>
            {variant === "A" && pct && <span className={styles.chip}>{fill(copy.chipPct, { pct })}</span>}
            <span>{variant === "A" ? copy.cheapBaskets(formatCount, stats.total) : copy.availableBaskets(formatCount, stats.total)}</span>
          </p>
        </div>

        <ol className={`${styles.steps} ${variant === "B" ? styles.stepsCompact : ""}`} aria-label={copy.introLabel}>
          {copy.steps.map((step, index) => {
            const Icon = STEP_ICONS[index];
            return (
              <li className={styles.step} key={step.title}>
                <span className={styles.stepIcon} aria-hidden="true"><Icon size={variant === "B" ? 16 : 19} strokeWidth={2.4} /></span>
                <p className={styles.stepTitle}>{step.title}</p>
                <p className={styles.stepCaption}>{step.caption}</p>
              </li>
            );
          })}
        </ol>

        <div className={styles.actions}>
          <a className={styles.cta} href="#kulha-offers-results" onClick={() => track("top_slot_cta_click", "results")}>{copy.cta}</a>
          <Link className={styles.how} href={localePath(locale, "/how-it-works")} onClick={() => track("top_slot_secondary_click", "how-it-works")}>{copy.howItWorks}</Link>
        </div>

        <button type="button" className={styles.close} aria-label={copy.dismiss} onClick={onDismiss}>
          <X size={18} strokeWidth={2.6} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { useReservations } from "@/components/reservations/ReservationsProvider";
import { trackOffersEvent } from "@/lib/analytics/offers-events";
import { initialTopSlotState, resolveTopSlotState, type IntroStats, type TopSlotHints } from "@/lib/offers/top-slot";
import { HINT_COOKIES, readHint, writeHint } from "@/lib/offers/top-slot-hints";
import { isWithinStripHorizon, pickupPhase } from "@/lib/reservations/pickup-phase";
import { FirstBasketIntro } from "./FirstBasketIntro";
import { PickupStrip } from "./PickupStrip";
import { TopSlotSkeleton } from "./OffersTopSlotSkeleton";

const DISMISS_SECONDS = 180 * 24 * 60 * 60;

/**
 * The one surface above the toolbar.
 *   pickup  someone has a basket to collect soon        -> slim reminder strip (also when filters are on)
 *   intro   a newcomer, nothing filtered                -> how it works + one live number + one button
 *   none    returning buyers, filters, closed intro     -> nothing (the grid already sells baskets)
 * `hints` come from cookies on the server, so the first paint is already the right state.
 */
export function OffersTopSlot({ locale, filtered, stats, hints }: {
  locale: SiteLocale;
  filtered: boolean;
  stats: IntroStats | null;
  hints: TopSlotHints;
}) {
  const reservations = useReservations();
  const [dismissed, setDismissed] = useState(hints.introOff);
  const hasIntroContent = stats !== null;

  const initial = useMemo(() => initialTopSlotState(hints, { filtered, hasIntroContent }), [hints, filtered, hasIntroContent]);
  const lead = reservations.active.find((entry) => isWithinStripHorizon(reservations.now, entry.instants)) ?? null;

  const state = resolveTopSlotState({
    session: reservations.session,
    reservations: reservations.phase,
    hasStripReservation: lead !== null,
    booked: hints.booked || reservations.hasEver === true,
    dismissed,
    filtered,
    hasIntroContent,
    initial,
  });
  const fresh = state !== initial;

  // Keep the experiment arm sticky: the server picked it, the browser remembers it.
  useEffect(() => {
    if (readHint(HINT_COOKIES.variant) !== hints.variant) writeHint(HINT_COOKIES.variant, hints.variant, 180 * 24 * 60 * 60);
  }, [hints.variant]);

  // One impression per state per page view.
  const seen = useRef<string | null>(null);
  const leadPhase = lead ? pickupPhase(reservations.now, lead.instants) : undefined;
  useEffect(() => {
    if (state !== "intro" && state !== "pickup") return;
    if (seen.current === state) return;
    seen.current = state;
    trackOffersEvent("top_slot_view", state === "intro"
      ? { state, variant: hints.variant, locale }
      : { state, phase: leadPhase, count: reservations.active.length, locale });
  }, [state, hints.variant, leadPhase, reservations.active.length, locale]);

  if (state === "none") return null;
  if (state === "pending") return <TopSlotSkeleton kind="pickup" locale={locale} />;
  if (state === "pickup" && lead) {
    return <PickupStrip locale={locale} item={lead} more={reservations.active.length - 1} initialNow={reservations.now} fresh={fresh} />;
  }
  if (state === "intro" && stats) {
    return (
      <FirstBasketIntro
        locale={locale}
        stats={stats}
        variant={hints.variant}
        fresh={fresh}
        onDismiss={() => {
          writeHint(HINT_COOKIES.introOff, "1", DISMISS_SECONDS);
          setDismissed(true);
          trackOffersEvent("top_slot_dismiss", { state: "intro", variant: hints.variant, locale });
        }}
      />
    );
  }
  return null;
}

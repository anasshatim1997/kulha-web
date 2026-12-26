"use client";

import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useSession } from "@/components/session/SessionProvider";
import { api } from "@/lib/api/client";
import { HINT_COOKIES, YEAR_SECONDS, readHint, writeHint } from "@/lib/offers/top-slot-hints";
import { activeReservations, isWithinStripHorizon, type ActiveReservation } from "@/lib/reservations/pickup-phase";
import type { Reservation, ReservationPage } from "@/lib/reservations/types";

/**
 * One reservations fetch for the whole app. The /offers ticket and the header badge both read it,
 * so the reminder follows people across pages without doubling the API calls.
 */
export type SessionKind = "loading" | "anonymous" | "customer" | "other";
export type ReservationsPhase = "idle" | "loading" | "ready" | "error";

export type ReservationsValue = {
  session: SessionKind;
  /** First word of the signed-in name, for greetings. */
  firstName: string | null;
  phase: ReservationsPhase;
  upcoming: Reservation[];
  /** Wall clock, refreshed every 30 s while something is upcoming. */
  now: number;
  /** Still to collect, most pressing first. */
  active: ActiveReservation[];
  /** Has this customer ever reserved? `null` while unknown (not a customer, or still checking). */
  hasEver: boolean | null;
  refresh: () => void;
};

const FALLBACK: ReservationsValue = { session: "loading", firstName: null, phase: "idle", upcoming: [], now: 0, active: [], hasEver: null, refresh: () => {} };
const ReservationsContext = createContext<ReservationsValue>(FALLBACK);

const MIN_REFETCH_MS = 15_000;
const PICKUP_HINT_MAX_SECONDS = 3 * 24 * 60 * 60;

/** Safe outside the provider (tests, isolated renders): it simply reports "unknown". */
export function useReservations(): ReservationsValue {
  return useContext(ReservationsContext);
}

export function ReservationsProvider({ children }: { children: ReactNode }) {
  const { state } = useSession();
  const pathname = usePathname();
  const session: SessionKind = state.status === "loading" ? "loading" : state.status === "anonymous" ? "anonymous" : state.user.roles.includes("CUSTOMER") ? "customer" : "other";
  const userId = state.status === "authenticated" && session === "customer" ? state.user.id : null;
  const firstName = state.status === "authenticated" ? (state.user.fullName?.trim().split(/\s+/)[0] || null) : null;

  const [phase, setPhase] = useState<ReservationsPhase>("idle");
  const [upcoming, setUpcoming] = useState<Reservation[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const [hasEver, setHasEver] = useState<boolean | null>(null);
  const [seenUser, setSeenUser] = useState<string | null>(null);
  const userRef = useRef<string | null>(null);
  const inFlight = useRef(false);
  const lastLoad = useRef(0);
  const historyFor = useRef<string | null>(null);

  const markBooked = useCallback(() => {
    setHasEver(true);
    writeHint(HINT_COOKIES.booked, "1", YEAR_SECONDS);
  }, []);

  /** Past or cancelled reservations also prove the person is not a newcomer. Asked once per person, and only when nothing is upcoming. */
  const checkHistory = useCallback(async (id: string) => {
    if (historyFor.current === id) return;
    historyFor.current = id;
    try {
      for (const status of ["past", "cancelled"] as const) {
        const page = await api.get<ReservationPage>(`/reservations?status=${status}&page=0&size=1`);
        if (userRef.current !== id) return;
        if ((page.items ?? []).length > 0 || (page.total ?? 0) > 0) {
          markBooked();
          return;
        }
      }
      setHasEver(false);
    } catch {
      // Unknown stays unknown: the cookie hint still decides, and the next refresh may ask again.
      if (historyFor.current === id) historyFor.current = null;
    }
  }, [markBooked]);

  const load = useCallback(async () => {
    const id = userRef.current;
    if (!id || inFlight.current) return;
    inFlight.current = true;
    try {
      const page = await api.get<ReservationPage>("/reservations?status=upcoming&page=0&size=10");
      if (userRef.current !== id) return;
      const items = page.items ?? [];
      const at = Date.now();
      lastLoad.current = at;
      setUpcoming(items);
      setNow(at);
      setPhase("ready");
      if (items.length > 0) markBooked();
      else if (readHint(HINT_COOKIES.booked) === "1") setHasEver(true);
      else void checkHistory(id);
      const lead = activeReservations(items, at).find((entry) => isWithinStripHorizon(at, entry.instants));
      if (lead) writeHint(HINT_COOKIES.pickup, "1", Math.min(PICKUP_HINT_MAX_SECONDS, Math.max(60, (lead.instants.end - at) / 1000)));
      else writeHint(HINT_COOKIES.pickup, null, 0);
    } catch {
      if (userRef.current === id) setPhase((current) => (current === "ready" ? current : "error"));
    } finally {
      inFlight.current = false;
    }
  }, [markBooked, checkHistory]);

  // A different person starts without any booking history, and no person means a clean slate.
  // Adjusted while rendering rather than in an effect, so nobody gets a frame of the previous person's data.
  if (seenUser !== userId) {
    setSeenUser(userId);
    setHasEver(null);
    if (userId) {
      setPhase((current) => (current === "ready" ? current : "loading"));
    } else {
      setPhase("idle");
      setUpcoming([]);
    }
  }

  useEffect(() => {
    historyFor.current = null;
  }, [userId]);

  useEffect(() => {
    userRef.current = userId;
    if (!userId) {
      if (state.status === "anonymous") writeHint(HINT_COOKIES.pickup, null, 0);
      return;
    }
    // Nothing is known about this person yet, so the load below must not be skipped as "too recent".
    lastLoad.current = 0;
  }, [userId, state.status]);

  // Loads when a person appears, and fetches fresh data when moving between pages (after booking or cancelling), at most every 15 s.
  useEffect(() => {
    if (!userId || Date.now() - lastLoad.current < MIN_REFETCH_MS) return;
    void load();
  }, [pathname, userId, load]);

  useEffect(() => {
    if (!userId) return;
    const refetch = () => { if (Date.now() - lastLoad.current >= MIN_REFETCH_MS) void load(); };
    const force = () => { lastLoad.current = 0; void load(); };
    const onVisible = () => { if (document.visibilityState === "visible") refetch(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("kulha:reservations-changed", force);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("kulha:reservations-changed", force);
    };
  }, [userId, load]);

  const hasUpcoming = upcoming.length > 0;
  useEffect(() => {
    if (!hasUpcoming) return;
    const interval = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(interval);
  }, [hasUpcoming]);

  const refresh = useCallback(() => { lastLoad.current = 0; void load(); }, [load]);
  const active = useMemo(() => activeReservations(upcoming, now), [upcoming, now]);

  const value = useMemo<ReservationsValue>(
    () => ({ session, firstName, phase, upcoming, now, active, hasEver, refresh }),
    [session, firstName, phase, upcoming, now, active, hasEver, refresh],
  );
  return <ReservationsContext.Provider value={value}>{children}</ReservationsContext.Provider>;
}

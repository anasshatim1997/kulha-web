/**
 * Analytics for the /offers campaign hero, reservation ticket, header reservation badge and top slot
 * (first-basket intro and pickup reminder strip).
 * Uses the vendor-neutral `window.dataLayer` (GTM/GA4) + `kulha:analytics` CustomEvent contract.
 * Legacy banner event names remain accepted so existing dashboards do not break. It never throws.
 */

export type OffersEventName =
  | "band_view"
  | "band_tab_select"
  | "band_click"
  | "band_locate"
  | "band_add_to_basket"
  | "ticket_click"
  | "header_reservations_click"
  | "top_slot_view"
  | "top_slot_cta_click"
  | "top_slot_secondary_click"
  | "top_slot_dismiss"
  | "pickup_details_click"
  | "pickup_directions_click"
  | "pickup_code_toggle";

export type OffersEventParams = {
  /** Campaign or feature area that was used, for example `brand_campaign`. */
  target?: string;
  /** Legacy banner tab name. */
  tab?: string;
  /** Campaign action value, pickup hour, or offer id depending on the target. */
  value?: string | number;
  /** upcoming | open | closing. */
  phase?: string;
  count?: number;
  locale?: "fr" | "en" | "ar";
  /** Which top slot surface the event belongs to. */
  state?: "intro" | "pickup";
  /** Experiment arm of the first-basket intro. */
  variant?: "A" | "B";
  /** Whether the pickup code panel is being opened (`true`) or closed (`false`). */
  open?: boolean;
};

type DataLayerWindow = Window & { dataLayer?: Array<Record<string, unknown>> };

export function trackOffersEvent(name: OffersEventName, params: OffersEventParams = {}): void {
  if (typeof window === "undefined") return;
  try {
    const payload: Record<string, unknown> = { event: name, ...params };
    const w = window as DataLayerWindow;
    (w.dataLayer ??= []).push(payload);
    window.dispatchEvent(new CustomEvent("kulha:analytics", { detail: payload }));
  } catch {
    /* analytics must never break the page */
  }
}

/**
 * Minimal, vendor-neutral analytics for the landing page.
 *
 * Events are pushed to `window.dataLayer` (GTM / GA4 compatible) and also dispatched as a
 * `kulha:analytics` CustomEvent so any other provider can subscribe without touching components.
 * Nothing is sent anywhere until a consumer (GTM, a script, a provider) is attached, and the helper
 * never throws: analytics must not break the page.
 */

export type LandingLocale = "fr" | "en" | "ar";

export type LandingEventName =
  | "landing_cta_click"
  | "landing_category_click"
  | "landing_offer_click"
  | "landing_offers_view_all"
  | "landing_how_step_view"
  | "landing_shop_cta_click"
  | "landing_faq_toggle"
  | "landing_section_view";

export type LandingEventParams = {
  /** Where on the page the event happened (e.g. "hero", "final_cta"). */
  placement?: string;
  /** Destination path or category slug. */
  target?: string;
  /** Free label (FAQ index, step number...). */
  label?: string;
  locale?: LandingLocale;
};

type DataLayerWindow = Window & { dataLayer?: Array<Record<string, unknown>> };

export function trackLandingEvent(name: LandingEventName, params: LandingEventParams = {}): void {
  if (typeof window === "undefined") return;
  try {
    const payload = { event: name, ...params };
    const w = window as DataLayerWindow;
    (w.dataLayer ??= []).push(payload);
    window.dispatchEvent(new CustomEvent("kulha:analytics", { detail: payload }));
  } catch {
    /* analytics must never break the page */
  }
}

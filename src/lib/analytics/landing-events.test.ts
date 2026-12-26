import { afterEach, describe, expect, it, vi } from "vitest";
import { trackLandingEvent } from "./landing-events";

afterEach(() => vi.unstubAllGlobals());

describe("trackLandingEvent", () => {
  it("does nothing on the server", () => {
    expect(() => trackLandingEvent("landing_cta_click")).not.toThrow();
  });

  it("pushes to dataLayer and dispatches a kulha:analytics event", () => {
    const fakeWindow = { dataLayer: [] as Array<Record<string, unknown>>, dispatchEvent: vi.fn() };
    vi.stubGlobal("window", fakeWindow);
    trackLandingEvent("landing_cta_click", { placement: "hero_primary", locale: "fr" });
    expect(fakeWindow.dataLayer).toEqual([{ event: "landing_cta_click", placement: "hero_primary", locale: "fr" }]);
    const dispatched = fakeWindow.dispatchEvent.mock.calls[0][0] as CustomEvent;
    expect(dispatched.type).toBe("kulha:analytics");
    expect(dispatched.detail).toMatchObject({ event: "landing_cta_click" });
  });

  it("creates dataLayer when it does not exist yet", () => {
    const fakeWindow: { dataLayer?: unknown[]; dispatchEvent: () => boolean } = { dispatchEvent: () => true };
    vi.stubGlobal("window", fakeWindow);
    trackLandingEvent("landing_faq_toggle", { label: "2" });
    expect(fakeWindow.dataLayer).toHaveLength(1);
  });

  it("never throws, even if a listener or dataLayer is broken", () => {
    vi.stubGlobal("window", { dataLayer: { push: () => { throw new Error("boom"); } }, dispatchEvent: () => { throw new Error("boom"); } });
    expect(() => trackLandingEvent("landing_section_view")).not.toThrow();
  });
});

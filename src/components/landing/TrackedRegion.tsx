"use client";

import type { ReactNode } from "react";
import { trackLandingEvent, type LandingEventName, type LandingEventParams } from "@/lib/analytics/landing-events";

/** Reports one analytics event whenever a link inside the region is clicked (used around server-rendered offer cards). */
export function TrackedRegion({ event, params, className, children }: { event: LandingEventName; params?: LandingEventParams; className?: string; children: ReactNode }) {
  return (
    // The handler only observes clicks that bubble up from real links; the region itself is not interactive.
    <div
      className={className}
      onClick={(e) => {
        const anchor = (e.target as Element).closest?.("a");
        if (anchor) trackLandingEvent(event, { target: anchor.getAttribute("href") ?? undefined, ...params });
      }}
    >
      {children}
    </div>
  );
}

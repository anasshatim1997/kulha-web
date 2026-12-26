"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { trackLandingEvent, type LandingEventName, type LandingEventParams } from "@/lib/analytics/landing-events";

type TrackedLinkProps = ComponentProps<typeof Link> & { event: LandingEventName; params?: LandingEventParams };

/** next/link that reports a landing analytics event on click, then navigates normally. */
export function TrackedLink({ event, params, onClick, ...props }: TrackedLinkProps) {
  return (
    <Link
      {...props}
      onClick={(e) => {
        trackLandingEvent(event, { target: typeof props.href === "string" ? props.href : undefined, ...params });
        onClick?.(e);
      }}
    />
  );
}

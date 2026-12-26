"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "./useReducedMotion";

/**
 * Marks the landing root with `data-motion="on"` once JavaScript is running and the visitor has not asked
 * for reduced motion. All "hidden until revealed" and "pinned scene" CSS is gated on that attribute, so
 * with no JavaScript, with reduced motion, or before hydration, every section is simply visible.
 *
 * It sets an attribute the landing root does not own in React, so it never fights with `data-landing-ready`,
 * which LandingLoadGate flips directly on the DOM.
 */
export function MotionMode() {
  const marker = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const root = marker.current?.closest<HTMLElement>("[data-landing-root]");
    if (!root) return;
    if (reduced) root.removeAttribute("data-motion");
    else root.setAttribute("data-motion", "on");
    return () => root.removeAttribute("data-motion");
  }, [reduced]);

  return <span ref={marker} hidden aria-hidden="true" />;
}

"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Flips to `true` the first time the element enters the viewport and never flips back.
 * Without IntersectionObserver (very old browsers) the element is simply treated as visible.
 */
export function useInViewOnce<T extends Element>(options: { threshold?: number; rootMargin?: string } = {}) {
  const { threshold = 0.18, rootMargin = "0px 0px -8% 0px" } = options;
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      const frame = window.requestAnimationFrame(() => setInView(true));
      return () => window.cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold, rootMargin },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold, rootMargin]);

  return [ref, inView] as const;
}

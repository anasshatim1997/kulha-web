"use client";

import { useEffect, type RefObject } from "react";

/**
 * Drives a "pinned" scroll scene.
 *
 * The scene element is tall (e.g. 300vh) and holds a `position: sticky` stage. This hook reports how far the
 * visitor has scrolled through it as a number from 0 to 1, throttled to one call per animation frame, and
 * only while the scene is near the viewport. `onProgress` should write straight to the DOM (CSS custom
 * properties / data attributes) instead of setting React state, so scrolling never triggers a re-render.
 */
export function useScrollProgress(
  sceneRef: RefObject<HTMLElement | null>,
  onProgress: (progress: number) => void,
  enabled: boolean,
) {
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || !enabled) return;

    let frame = 0;
    let visible = true;

    const measure = () => {
      frame = 0;
      const rect = scene.getBoundingClientRect();
      const travel = rect.height - window.innerHeight;
      const progress = travel > 0 ? Math.min(1, Math.max(0, -rect.top / travel)) : 0;
      onProgress(progress);
    };
    const schedule = () => {
      if (!visible || frame) return;
      frame = window.requestAnimationFrame(measure);
    };

    const observer = typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver((entries) => {
          visible = entries.some((entry) => entry.isIntersecting);
          if (visible) schedule();
        }, { rootMargin: "20% 0px 20% 0px" });
    observer?.observe(scene);

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();

    return () => {
      observer?.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [sceneRef, onProgress, enabled]);
}

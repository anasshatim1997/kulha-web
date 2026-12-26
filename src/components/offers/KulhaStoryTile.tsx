"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { trackOffersEvent } from "@/lib/analytics/offers-events";
import styles from "./KulhaStoryTile.module.css";

type FilmClip = {
  localSrc: string;
  remoteSrc: string;
  poster: string;
};

/**
 * One visual-only film sequence for the marketplace feature tile.
 * The sequence is made from real Pexels footage, not generated stills.
 * There is deliberately no headline, CTA, chapter UI, progress bar or
 * text overlay: the customer journey is communicated by the footage itself.
 */
const FILM_CLIPS: FilmClip[] = [
  {
    localSrc: "/videos/kulha-supermarket-browse.mp4",
    remoteSrc: "https://www.pexels.com/download/video/5103995/?fps=29.97&h=1080&w=1920",
    poster: "https://images.pexels.com/videos/5103995/pexels-photo-5103995.jpeg?auto=compress&dpr=1&h=750&w=1260",
  },
  {
    localSrc: "/videos/kulha-supermarket-select.mp4",
    remoteSrc: "https://www.pexels.com/download/video/5104001/?fps=29.97&h=1080&w=1920",
    poster: "https://images.pexels.com/videos/5104001/pexels-photo-5104001.jpeg?auto=compress&dpr=1&h=750&w=1260",
  },
  {
    localSrc: "/videos/kulha-supermarket-phone.mp4",
    remoteSrc: "https://www.pexels.com/download/video/4121750/",
    poster: "https://images.pexels.com/videos/4121750/pexels-photo-4121750.jpeg?auto=compress&dpr=1&h=750&w=1260",
  },
  {
    localSrc: "/videos/kulha-supermarket-pickup.mp4",
    remoteSrc: "https://www.pexels.com/download/video/5896101/?fps=29.97&h=1080&w=1920",
    poster: "https://images.pexels.com/videos/5896101/pexels-photo-5896101.jpeg?auto=compress&dpr=1&h=750&w=1260",
  },
];

const CROSSFADE_MS = 720;
const TRANSITION_LEAD_SECONDS = 0.85;

const accessibleDescription: Record<SiteLocale, string> = {
  fr: "Film KULHA : découvrir des produits en magasin, choisir son panier et le récupérer auprès du commerçant.",
  en: "KULHA film: discover products in store, choose a basket and collect it from the retailer.",
  ar: "فيلم كولها: اكتشف المنتجات في المتجر، واختر سلتك، ثم استلمها من المتجر.",
};

export function KulhaStoryTile({ locale }: { locale: SiteLocale; offerImages?: string[] }) {
  const rootRef = useRef<HTMLElement>(null);
  const videoRefs = useRef<Array<HTMLVideoElement | null>>(Array(FILM_CLIPS.length).fill(null));
  const transitionTimer = useRef<number | null>(null);
  const pendingFrom = useRef<number | null>(null);
  const pendingTo = useRef<number | null>(null);
  const switching = useRef(false);
  const viewed = useRef(false);

  const [activeClip, setActiveClip] = useState(0);
  const [inView, setInView] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [remoteSources, setRemoteSources] = useState<boolean[]>(() => Array(FILM_CLIPS.length).fill(false));
  const [failedClips, setFailedClips] = useState<boolean[]>(() => Array(FILM_CLIPS.length).fill(false));

  const shouldPlay = inView && pageVisible && !reducedMotion;
  const nextClip = (activeClip + 1) % FILM_CLIPS.length;

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener?.("change", update);
    return () => media.removeEventListener?.("change", update);
  }, []);

  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      // No observer support: treat the tile as on screen. Deferred, so the effect body itself never sets state.
      const fallback = window.setTimeout(() => setInView(true), 0);
      return () => window.clearTimeout(fallback);
    }

    const observer = new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting);
      if (entry.isIntersecting && !viewed.current) {
        viewed.current = true;
        trackOffersEvent("band_view", { target: "supermarket_video_only", locale });
      }
    }, { threshold: 0.15 });

    observer.observe(node);
    return () => observer.disconnect();
  }, [locale]);

  useEffect(() => {
    const update = () => setPageVisible(document.visibilityState === "visible");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  const playClip = useCallback((index: number) => {
    const video = videoRefs.current[index];
    if (!video || failedClips[index]) return;
    const playback = video.play();
    if (playback && typeof playback.catch === "function") void playback.catch(() => undefined);
  }, [failedClips]);

  const transitionTo = useCallback((fromIndex: number) => {
    if (switching.current) return;

    let nextIndex = (fromIndex + 1) % FILM_CLIPS.length;
    for (let attempt = 0; attempt < FILM_CLIPS.length && failedClips[nextIndex]; attempt += 1) {
      nextIndex = (nextIndex + 1) % FILM_CLIPS.length;
    }
    if (nextIndex === fromIndex || failedClips[nextIndex]) return;

    const nextVideo = videoRefs.current[nextIndex];
    if (!nextVideo || nextVideo.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
      pendingFrom.current = fromIndex;
      pendingTo.current = nextIndex;
      return;
    }

    switching.current = true;
    pendingFrom.current = null;
    pendingTo.current = null;
    try { nextVideo.currentTime = 0; } catch { /* Ignore a stale media seek. */ }
    setActiveClip(nextIndex);
    if (shouldPlay) playClip(nextIndex);

    if (transitionTimer.current !== null) window.clearTimeout(transitionTimer.current);
    transitionTimer.current = window.setTimeout(() => {
      const previousVideo = videoRefs.current[fromIndex];
      previousVideo?.pause();
      if (previousVideo) {
        try { previousVideo.currentTime = 0; } catch { /* Ignore a stale media seek. */ }
      }
      switching.current = false;
    }, CROSSFADE_MS);
  }, [failedClips, playClip, shouldPlay]);

  useEffect(() => {
    if (shouldPlay) {
      playClip(activeClip);
    } else {
      videoRefs.current.forEach((video) => video?.pause());
    }
  }, [activeClip, shouldPlay, playClip]);

  useEffect(() => () => {
    if (transitionTimer.current !== null) window.clearTimeout(transitionTimer.current);
    videoRefs.current.forEach((video) => video?.pause());
  }, []);

  const handleCanPlay = (index: number) => {
    const waitingFrom = pendingFrom.current;
    if (waitingFrom !== null && pendingTo.current === index && shouldPlay) {
      transitionTo(waitingFrom);
    } else if (index === activeClip && shouldPlay) {
      playClip(index);
    }
  };

  const handleVideoError = (index: number) => {
    if (!remoteSources[index]) {
      setRemoteSources((current) => current.map((remote, i) => i === index ? true : remote));
      return;
    }

    setFailedClips((current) => current.map((failed, i) => i === index ? true : failed));
    if (index === activeClip) {
      const nextAvailable = FILM_CLIPS.findIndex((_, i) => i !== index && !failedClips[i]);
      if (nextAvailable >= 0) setActiveClip(nextAvailable);
    }
  };

  const handleTimeUpdate = (index: number, video: HTMLVideoElement) => {
    if (index !== activeClip || switching.current || !Number.isFinite(video.duration) || video.duration <= 0) return;
    if (video.duration - video.currentTime <= TRANSITION_LEAD_SECONDS) transitionTo(index);
  };

  return (
    <article
      ref={rootRef}
      className={styles.tile}
      role="img"
      aria-label={accessibleDescription[locale]}
      data-testid="kulha-video-only-story"
    >
      <div className={styles.film}>
        {FILM_CLIPS.map((clip, index) => (
          <video
            key={clip.localSrc}
            ref={(node) => { videoRefs.current[index] = node; }}
            className={`${styles.filmVideo} ${index === activeClip ? styles.videoActive : styles.videoIdle}`}
            src={remoteSources[index] ? clip.remoteSrc : clip.localSrc}
            muted
            playsInline
            preload={index === activeClip || index === nextClip ? "auto" : "metadata"}
            poster={clip.poster}
            disablePictureInPicture
            disableRemotePlayback
            tabIndex={-1}
            aria-hidden="true"
            onCanPlay={() => handleCanPlay(index)}
            onTimeUpdate={(event) => handleTimeUpdate(index, event.currentTarget)}
            onEnded={() => { if (index === activeClip) transitionTo(index); }}
            onError={() => handleVideoError(index)}
          />
        ))}
      </div>
    </article>
  );
}

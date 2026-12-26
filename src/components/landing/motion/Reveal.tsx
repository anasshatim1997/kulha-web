"use client";

import type { CSSProperties, ElementType, ReactNode } from "react";
import { useInViewOnce } from "./useInViewOnce";
import styles from "./motion.module.css";

type RevealProps = {
  children: ReactNode;
  as?: ElementType;
  className?: string;
  /** Stagger in milliseconds. */
  delay?: number;
  /** "up" (default) lifts into place, "lines" reveals headline lines through a mask, "none" only toggles state. */
  variant?: "up" | "lines" | "none";
  id?: string;
};

/**
 * Wraps a block so it animates in the first time it scrolls into view.
 * The hidden starting state only exists when the landing root carries `data-motion="on"`.
 */
export function Reveal({ children, as, className, delay = 0, variant = "up", id }: RevealProps) {
  const Tag = (as ?? "div") as ElementType;
  const [ref, inView] = useInViewOnce<HTMLElement>();
  const classes = [styles.reveal, variant === "lines" ? styles.lines : variant === "up" ? styles.up : "", className].filter(Boolean).join(" ");
  return (
    <Tag ref={ref} id={id} className={classes} data-in={inView ? "" : undefined} style={{ "--delay": `${delay}ms` } as CSSProperties}>
      {children}
    </Tag>
  );
}

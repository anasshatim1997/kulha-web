import type { CSSProperties } from "react";
import Image from "next/image";
import styles from "./brand-bag.module.css";

type BrandBagProps = {
  /** "intro" pops the bag in with the sunburst and a shine sweep, then floats. "idle" only floats. "still" never moves. */
  variant?: "intro" | "idle" | "still";
  /** Empty by default: the bag is decoration when a heading already names the brand. */
  alt?: string;
  priority?: boolean;
  sizes?: string;
  /** Sunburst ray colour (any CSS colour). */
  sunColor?: string;
  className?: string;
  /** Pinned to the artwork, so it floats with the bag. */
  children?: import("react").ReactNode;
};

/**
 * The KULHA! bag (the existing /brand/kulha-bag.png, 1129x1308) with its sunburst and a shine that is masked to the
 * bag's own silhouette. The component fills the width of its container and keeps the artwork's aspect ratio.
 */
export function BrandBag({ variant = "idle", alt = "", priority = false, sizes = "(max-width: 760px) 70vw, 480px", sunColor, className, children }: BrandBagProps) {
  const style = { "--bag-url": "url(/brand/kulha-bag.png)", ...(sunColor ? { "--sun-color": sunColor } : {}) } as CSSProperties;
  return (
    <div className={`${styles.bag} ${styles[variant]}${className ? ` ${className}` : ""}`} style={style}>
      <span className={styles.sun} aria-hidden="true" />
      <div className={styles.art}>
        <Image className={styles.img} src="/brand/kulha-bag.png" alt={alt} width={1129} height={1308} priority={priority} sizes={sizes} />
        <span className={styles.shine} aria-hidden="true" />
        {children}
      </div>
    </div>
  );
}

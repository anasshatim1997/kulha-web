import { ArtShapes, artKind, type ArtKind } from "@/components/offers/OfferArt";
import styles from "./offer-detail.module.css";

/** Where each illustration sits and how big it is on the 676 x 460 stage. [centre x, centre y, scale] of the artwork. */
const PLACEMENT: Record<ArtKind, [number, number, number]> = {
  bread: [190, 87, 2.5],
  meal: [190, 80, 2.55],
  grocery: [198, 92, 2.55],
  produce: [190, 103, 2.7],
  drink: [205, 95, 2.7],
  surprise: [84, 119, 2.1],
};

const SPARKLES: Array<[number, number, number, string]> = [
  [128, 96, 22, "0s"], [560, 150, 18, ".6s"], [596, 330, 24, "1.1s"], [96, 300, 16, "1.6s"],
];

/** The stage artwork for a basket without a photo. Decorative: the heading already says what the basket is. */
export function OfferScene({ category }: { category: string }) {
  const kind = artKind(category);
  const [cx, cy, scale] = PLACEMENT[kind];
  return (
    <svg className={styles.scene} viewBox="0 0 676 460" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <circle cx="338" cy="252" r="176" fill="#fff" opacity={kind === "surprise" ? 0.07 : 0.34} />
      <circle cx="338" cy="252" r="128" fill="#fff" opacity={kind === "surprise" ? 0.07 : 0.28} />
      <ellipse cx="338" cy="402" rx="168" ry="18" fill="#073324" opacity=".14" />
      <g transform={`translate(338 232) scale(${scale}) translate(${-cx} ${-cy})`}><ArtShapes kind={kind} /></g>
      {SPARKLES.map(([x, y, size, delay]) => (
        <path
          key={`${x}-${y}`}
          className={styles.spk}
          style={{ ["--dl" as string]: delay }}
          transform={`translate(${x} ${y}) scale(${size / 24}) translate(-12 -12)`}
          d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2Z"
          fill="#fdbe2e"
        />
      ))}
    </svg>
  );
}

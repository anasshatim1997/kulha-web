import type { ReactNode } from "react";

/**
 * Flat illustrations for baskets without a photo, one per category (from the marketplace design).
 * Server-safe and dependency-free: a card or a detail page just picks the kind from the API category.
 */
export type ArtKind = "bread" | "meal" | "grocery" | "produce" | "drink" | "surprise";

export function artKind(category: string): ArtKind {
  switch (category) {
    case "BREAD_PASTRY": return "bread";
    case "PREPARED_MEALS": return "meal";
    case "FRUIT_VEG": return "produce";
    case "DRINKS": return "drink";
    case "SURPRISE_BASKET": return "surprise";
    default: return "grocery";
  }
}

/** Flat colour behind the art (the surprise basket has its own rays, see the stylesheets). */
export const ART_TONE: Record<ArtKind, string> = {
  bread: "#f6dfb5", meal: "#f7d3c4", grocery: "#dcebc6", produce: "#e6f0c9", drink: "#d6ebe3", surprise: "#0d4531",
};

/** Tight crop of each illustration for round category tiles. */
export const ART_TILE_VIEWBOX: Record<ArtKind, string> = {
  bread: "110 14 156 156", meal: "120 8 140 140", grocery: "130 20 140 140", produce: "110 40 150 130", drink: "130 20 140 150", surprise: "0 0 160 200",
};

const shapes: Record<ArtKind, ReactNode> = {
  meal: (
    <g>
      <ellipse cx="190" cy="130" rx="68" ry="14" fill="#b5472f" />
      <path d="M130 126Q190 16 250 126Z" fill="#e0664a" />
      <path d="M146 102Q190 90 234 102" stroke="#fcf4e7" strokeWidth="4" fill="none" strokeLinecap="round" />
      <circle cx="168" cy="116" r="3" fill="#fcf4e7" /><circle cx="190" cy="118" r="3" fill="#fcf4e7" /><circle cx="212" cy="116" r="3" fill="#fcf4e7" />
      <circle cx="190" cy="42" r="7" fill="#f2b84a" />
      <path d="M176 30q-7-9 0-17M204 30q-7-9 0-17" stroke="#fff" strokeOpacity=".85" strokeWidth="3" fill="none" strokeLinecap="round" />
    </g>
  ),
  grocery: (
    <g>
      <path d="M172 68c0-20 44-20 44 0" stroke="#a8742a" strokeWidth="4" fill="none" />
      <path d="M166 70c-8-26 2-40 14-44 4 20 0 34-14 44Z" fill="#7ec34a" />
      <path d="M196 70c2-30 16-40 30-38 0 20-10 32-30 38Z" fill="#4f9a37" />
      <circle cx="238" cy="68" r="12" fill="#ee3f29" />
      <path d="M144 66h100l8 86q0 6-6 6h-104q-6 0-6-6z" fill="#e9b868" />
      <rect x="170" y="98" width="54" height="34" rx="8" fill="#fcf4e7" />
      <path d="M186 122c0-8 5-12 14-12 0 8-5 12-14 12Z" fill="#7ec34a" />
    </g>
  ),
  bread: (
    <g>
      <g transform="rotate(24 235 82)">
        <rect x="222" y="24" width="26" height="116" rx="13" fill="#c97a2e" />
        <path d="M228 46l14-7M228 68l14-7M228 90l14-7M228 112l14-7" stroke="#efc07a" strokeWidth="4" strokeLinecap="round" />
      </g>
      <ellipse cx="176" cy="112" rx="60" ry="38" fill="#d58c3c" />
      <ellipse cx="164" cy="96" rx="38" ry="19" fill="#e6a455" opacity=".7" />
      <path d="M146 94q8-10 17-2M168 86q8-10 17-2M188 96q8-10 17-2" stroke="#f3d09a" strokeWidth="5" fill="none" strokeLinecap="round" />
    </g>
  ),
  produce: (
    <g>
      <circle cx="160" cy="108" r="36" fill="#ee3f29" />
      <ellipse cx="148" cy="94" rx="10" ry="6" fill="#fff" opacity=".35" />
      <path d="M160 72l-9 9 9-3 9 3-9-9Z" fill="#3f8a2e" />
      <circle cx="228" cy="120" r="30" fill="#f6a21e" />
      <ellipse cx="218" cy="108" rx="8" ry="5" fill="#fff" opacity=".35" />
      <path d="M228 90c0-8 6-12 14-12 0 8-6 12-14 12Z" fill="#4f9a37" />
      <path d="M196 62c8-10 22-12 30-6-6 10-20 14-30 6Z" fill="#7ec34a" />
    </g>
  ),
  drink: (
    <g>
      <rect x="152" y="70" width="46" height="84" rx="14" fill="#f6a21e" />
      <rect x="165" y="44" width="20" height="30" rx="5" fill="#bfe0d3" />
      <rect x="163" y="36" width="24" height="11" rx="3" fill="#073324" />
      <rect x="158" y="96" width="34" height="30" rx="6" fill="#fcf4e7" />
      <circle cx="175" cy="111" r="7" fill="#f6a21e" />
      <path d="M214 80h44l-6 68q0 5-5 5h-22q-5 0-5-5z" fill="#fff" fillOpacity=".9" />
      <path d="M217 104h38l-3.5 44q0 4-4 4h-23q-4 0-4-4z" fill="#f6a21e" />
      <path d="M244 74l8-30" stroke="#ee3f29" strokeWidth="4" strokeLinecap="round" />
    </g>
  ),
  surprise: (
    <g transform="translate(26 36) scale(.72)">
      <path d="M58 72C58 34 102 34 102 72" fill="none" stroke="#fdbe2e" strokeWidth="6" strokeLinecap="round" />
      <path d="M22 66h116l10 122q1 8-7 8H19q-8 0-7-8L22 66Z" fill="#fcf4e7" />
      <rect x="38" y="104" width="84" height="62" rx="12" fill="#073324" />
      <text x="80" y="153" textAnchor="middle" fontFamily="Nunito,sans-serif" fontWeight={1000} fontSize="52" fill="#fdbe2e">?</text>
    </g>
  ),
};

/** The bare shapes, for callers that bring their own <svg> and viewBox (category tiles, the detail stage). */
export function ArtShapes({ kind }: { kind: ArtKind }) {
  return <>{shapes[kind]}</>;
}

/** Card thumbnail: fills its parent, crops to the card ratio. */
export function OfferArt({ category, className }: { category: string; className?: string }) {
  const kind = artKind(category);
  return (
    <svg className={className} viewBox="42 0 290 181" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      {kind === "surprise" ? <g transform="translate(112 0)">{shapes.surprise}</g> : shapes[kind]}
    </svg>
  );
}

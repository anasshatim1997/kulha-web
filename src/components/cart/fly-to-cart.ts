/**
 * "Added to the basket" feedback, shared by every add button.
 *
 * A small token leaves the button that was pressed, lobs over to the basket in the header, and the header reacts when it lands.
 * Plain DOM and the Web Animations API, no React state, so any click handler can call it.
 * With reduced motion, no visible basket, or no Web Animations support, it only announces the add: the header still reacts, nothing moves.
 */

/** Fired on `window` each time a basket reaches the header basket (or straight away when there is nothing to fly to). */
export const CART_ADDED_EVENT = "kulha:cart-item-added";
/** Sits on the icon of the header basket: the place every token flies to. */
export const CART_TARGET_ATTRIBUTE = "data-cart-target";
/** Sits on a control that flies and announces by itself, so the header does not also react to the raw click. */
export const CART_FLY_ATTRIBUTE = "data-cart-fly";

export type FlyOptions = {
  /** Photo of the basket, shown inside the token. Without one the token shows a basket icon. */
  imageUrl?: string | null;
  /** Wait before leaving, so several baskets can follow one another. */
  delayMs?: number;
};

type Point = { x: number; y: number };

const TOKEN_SIZE = 46;
const PATH_STEPS = 20;
const LAYER = "2147483000";
const BASKET_ICON = "<svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M6 8h12l-1 12H7L6 8Z\"/><path d=\"M9 8a3 3 0 0 1 6 0\"/></svg>";

const announce = () => window.dispatchEvent(new Event(CART_ADDED_EVENT));
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const centerOf = (rect: DOMRect): Point => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });

/** The header basket that is actually on screen (a page can hold more than one header layout). */
function findTarget(): HTMLElement | null {
  const nodes = Array.from(document.querySelectorAll<HTMLElement>(`[${CART_TARGET_ATTRIBUTE}]`));
  return nodes.find((node) => {
    const rect = node.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
  }) ?? null;
}

/** Bows the path towards the upper side so the token lobs up and over instead of sliding under other things. */
function controlPoint(from: Point, to: Point): Point {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy) || 1;
  const bulge = Math.min(150, Math.max(48, length * 0.3));
  let nx = dy / length;
  let ny = -dx / length;
  if (ny > 0) { nx = -nx; ny = -ny; }
  const margin = 24;
  return {
    x: Math.min(window.innerWidth - margin, Math.max(margin, (from.x + to.x) / 2 + nx * bulge)),
    y: Math.min(window.innerHeight - margin, Math.max(margin, (from.y + to.y) / 2 + ny * bulge)),
  };
}

/** A quadratic curve sampled into keyframes: eased along the path, a small pop as it leaves, then shrinking into the icon. */
function pathFrames(from: Point, to: Point, control: Point): Keyframe[] {
  const frames: Keyframe[] = [];
  for (let step = 0; step <= PATH_STEPS; step += 1) {
    const t = step / PATH_STEPS;
    const e = easeInOutCubic(t);
    const u = 1 - e;
    const x = u * u * from.x + 2 * u * e * control.x + e * e * to.x;
    const y = u * u * from.y + 2 * u * e * control.y + e * e * to.y;
    const scale = t < 0.18 ? 0.7 + (t / 0.18) * 0.45 : 1.15 - ((t - 0.18) / 0.82) * 0.75;
    frames.push({
      offset: t,
      transform: `translate3d(${(x - TOKEN_SIZE / 2).toFixed(1)}px, ${(y - TOKEN_SIZE / 2).toFixed(1)}px, 0) scale(${scale.toFixed(3)})`,
      opacity: t > 0.9 ? Math.max(0, (1 - t) * 10) : 1,
    });
  }
  return frames;
}

function makeToken(imageUrl: string | null): HTMLDivElement {
  const token = document.createElement("div");
  token.setAttribute("aria-hidden", "true");
  Object.assign(token.style, {
    position: "fixed", left: "0", top: "0", zIndex: LAYER, boxSizing: "border-box",
    width: `${TOKEN_SIZE}px`, height: `${TOKEN_SIZE}px`, display: "grid", placeItems: "center", overflow: "hidden",
    border: "3px solid #fffdf8", borderRadius: "50%", background: "#fdbe2e", color: "#073324",
    boxShadow: "0 12px 24px -6px rgb(7 51 36 / 45%)", pointerEvents: "none", willChange: "transform, opacity",
  });
  if (imageUrl) {
    const image = document.createElement("img");
    image.alt = "";
    image.decoding = "async";
    image.src = imageUrl;
    Object.assign(image.style, { display: "block", width: "100%", height: "100%", objectFit: "cover" });
    image.onerror = () => { image.remove(); token.innerHTML = BASKET_ICON; };
    token.appendChild(image);
  } else {
    token.innerHTML = BASKET_ICON;
  }
  return token;
}

/** A few specks thrown off the basket icon when a token lands. */
function burst(at: Point): void {
  const specks = 8;
  for (let i = 0; i < specks; i += 1) {
    const size = i % 2 ? 6 : 8;
    const speck = document.createElement("span");
    speck.setAttribute("aria-hidden", "true");
    Object.assign(speck.style, {
      position: "fixed", left: "0", top: "0", zIndex: LAYER, width: `${size}px`, height: `${size}px`,
      borderRadius: "50%", background: i % 2 ? "#073324" : "#fdbe2e", pointerEvents: "none",
    });
    document.body.appendChild(speck);
    const angle = (Math.PI * 2 * i) / specks + 0.3;
    const reach = 26 + (i % 3) * 6;
    const animation = speck.animate([
      { transform: `translate3d(${at.x - size / 2}px, ${at.y - size / 2}px, 0) scale(1)`, opacity: 1 },
      { transform: `translate3d(${at.x + Math.cos(angle) * reach - size / 2}px, ${at.y + Math.sin(angle) * reach - size / 2}px, 0) scale(0.2)`, opacity: 0 },
    ], { duration: 460, easing: "cubic-bezier(.2,.7,.2,1)", fill: "forwards" });
    animation.onfinish = () => speck.remove();
    animation.oncancel = () => speck.remove();
  }
}

/**
 * Sends one token from `from` (usually the button that was pressed) to the header basket.
 * Call it from the click handler itself: the button is measured right away, before React swaps it for its "in basket" state.
 */
export function flyToCart(from: Element | null, options: FlyOptions = {}): void {
  if (typeof window === "undefined") return;
  const { imageUrl = null, delayMs = 0 } = options;
  const rect = from?.getBoundingClientRect();
  const origin: Point | null = rect && rect.width > 0 && rect.height > 0 ? centerOf(rect) : null;

  const run = () => {
    const target = findTarget();
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (!origin || !target || calm || typeof Element.prototype.animate !== "function") {
      announce();
      return;
    }
    const end = centerOf(target.getBoundingClientRect());
    const token = makeToken(imageUrl);
    document.body.appendChild(token);
    const distance = Math.hypot(end.x - origin.x, end.y - origin.y);
    const flight = token.animate(pathFrames(origin, end, controlPoint(origin, end)), {
      duration: Math.round(560 + Math.min(240, distance * 0.16)),
      easing: "linear",
      fill: "forwards",
    });
    flight.onfinish = () => { token.remove(); burst(end); announce(); };
    flight.oncancel = () => token.remove();
  };

  if (delayMs > 0) window.setTimeout(run, delayMs);
  else run();
}

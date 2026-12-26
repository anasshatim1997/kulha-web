"use client";

import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { CART_STORAGE_KEY, addToCart, cartTotals, parseCart, removeFromCart, type AddResult, type CartItem, type CartTotals } from "@/lib/cart/cart-utils";

type CartContextValue = {
  items: CartItem[];
  ready: boolean;
  totals: CartTotals;
  has: (offerId: string) => boolean;
  add: (item: CartItem) => AddResult["status"];
  remove: (offerId: string) => void;
  clear: () => void;
  replace: (items: CartItem[]) => void;
};

const CartContext = createContext<CartContextValue | null>(null);

function readStorage(): CartItem[] {
  try {
    return parseCart(window.localStorage.getItem(CART_STORAGE_KEY));
  } catch {
    return [];
  }
}

function writeStorage(items: CartItem[]): void {
  try {
    if (items.length) window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    else window.localStorage.removeItem(CART_STORAGE_KEY);
  } catch {
    // Private mode or a full disk must never break the page. The basket then lives in memory only.
  }
}

const EMPTY_ITEMS: CartItem[] = [];

/**
 * The basket as an external store: localStorage is the source of truth, this keeps one parsed copy of it
 * (so React gets a stable snapshot) and tells React when it changes, here or in another tab.
 * The copy also holds the basket when storage is unavailable, so it then lives in memory only.
 */
function createCartStore() {
  let items = EMPTY_ITEMS;
  let loaded = false;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((listener) => listener());
  const load = () => {
    items = readStorage();
    loaded = true;
  };

  return {
    /** Browser only. Reads storage once, on first use, then answers from the copy. */
    getSnapshot(): CartItem[] {
      if (!loaded) load();
      return items;
    },
    /** Server render and the hydration pass: an empty basket, as before the first effect used to run. */
    getServerSnapshot(): CartItem[] {
      return EMPTY_ITEMS;
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      const onStorage = (event: StorageEvent) => {
        if (event.key === CART_STORAGE_KEY || event.key === null) {
          load();
          emit();
        }
      };
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", onStorage);
      };
    },
    commit(next: CartItem[]) {
      items = next;
      loaded = true;
      writeStorage(next);
      emit();
    },
  };
}

const subscribeNever = () => () => undefined;

export function CartProvider({ children }: { children: ReactNode }) {
  const [store] = useState(createCartStore);
  const items = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  // false for the server render and the hydration pass, true from the first client render after it.
  const ready = useSyncExternalStore(subscribeNever, () => true, () => false);

  const commit = useCallback((next: CartItem[]) => store.commit(next), [store]);

  const add = useCallback((item: CartItem): AddResult["status"] => {
    const current = readStorage();
    const base = current.length >= items.length ? current : items;
    const result = addToCart(base, item);
    if (result.status === "added") commit(result.items);
    return result.status;
  }, [commit, items]);

  const remove = useCallback((offerId: string) => commit(removeFromCart(readStorage(), offerId)), [commit]);
  const clear = useCallback(() => commit([]), [commit]);
  const replace = useCallback((next: CartItem[]) => commit(next), [commit]);
  const has = useCallback((offerId: string) => items.some((item) => item.offerId === offerId), [items]);
  const totals = useMemo(() => cartTotals(items), [items]);

  const value = useMemo<CartContextValue>(() => ({ items, ready, totals, has, add, remove, clear, replace }), [items, ready, totals, has, add, remove, clear, replace]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

const emptyCart: CartContextValue = {
  items: [], ready: false, totals: { totalMinor: 0, regularMinor: 0, savingsMinor: 0 },
  has: () => false, add: () => "full", remove: () => undefined, clear: () => undefined, replace: () => undefined,
};

/** Safe outside a provider (server rendering of isolated components and unit tests): behaves as an empty, read-only basket. */
export function useCart(): CartContextValue {
  return useContext(CartContext) ?? emptyCart;
}

"use client";
import { useSyncExternalStore } from "react";
import type { PublicOffer } from "@/lib/offers/public-api";

export type BasketItem = { id: string; title: string; merchant: string; priceMinor: number; originalPriceMinor: number | null; max: number; pickupStart: string; pickupEnd: string; qty: number };
const KEY = "kulha.basket.v1";
const EMPTY: BasketItem[] = [];
let cache: BasketItem[] | null = null;
const listeners = new Set<() => void>();

function read() {
  if (!cache) {
    try { const v = JSON.parse(localStorage.getItem(KEY) ?? "[]"); cache = Array.isArray(v) ? v : []; } catch { cache = []; }
  }
  return cache!;
}
export function setBasket(next: BasketItem[]) {
  cache = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  listeners.forEach((f) => f());
}
export function addToBasket(o: PublicOffer) {
  if (o.availableUnits <= 0 || read().some((i) => i.id === o.id)) return;
  setBasket([...read(), { id: o.id, title: o.title, merchant: o.merchant.name, priceMinor: o.priceMinor, originalPriceMinor: o.originalPriceMinor, max: o.availableUnits, pickupStart: o.pickupStart, pickupEnd: o.pickupEnd, qty: 1 }]);
}
export const removeFromBasket = (id: string) => setBasket(read().filter((i) => i.id !== id));
function subscribe(f: () => void) {
  const sync = (e: StorageEvent) => { if (e.key === KEY) { cache = null; f(); } };
  listeners.add(f);
  window.addEventListener("storage", sync);
  return () => { listeners.delete(f); window.removeEventListener("storage", sync); };
}
export const useBasket = () => useSyncExternalStore(subscribe, read, () => EMPTY);

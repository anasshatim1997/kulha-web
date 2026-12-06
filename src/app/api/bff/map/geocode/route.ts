import type { NextRequest } from "next/server";
import { getConfig } from "@/lib/config";
import { isTrustedMutation } from "@/lib/security/origin";

export const runtime = "nodejs";

const CACHE_TTL = 30 * 24 * 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 2000;
const MAX_ACTIVE_LOOKUPS = 2;
const MAX_PENDING_LOOKUPS = 20;
const UPSTREAM_INTERVAL_MS = process.env.NODE_ENV === "test" ? 0 : 1100;
const geocodeCache = new Map<string, { expiresAt: number; location: GeocodeLocation | null }>();
const requestQueue: Array<() => void> = [];
let activeLookups = 0;
let nextUpstreamStartAt = 0;

type GeocodeLocation = {
  latitude: number;
  longitude: number;
  displayName: string;
  accuracy: "address" | "street" | "area";
};

type NominatimResult = {
  lat?: string;
  lon?: string;
  display_name?: string;
  type?: string;
  addresstype?: string;
};

export class GeocodeOverloadedError extends Error {
  constructor() {
    super("Geocoding capacity is temporarily full");
    this.name = "GeocodeOverloadedError";
  }
}

function clean(value: unknown, maximum: number): string {
  return typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, maximum) : "";
}

function accuracyOf(result: NominatimResult): GeocodeLocation["accuracy"] {
  const type = (result.addresstype ?? result.type ?? "").toLowerCase();
  if (["house", "building", "amenity", "shop", "office"].includes(type)) return "address";
  if (["road", "residential", "neighbourhood", "suburb", "quarter"].includes(type)) return "street";
  return "area";
}

function cacheKey(query: string, locale: string) {
  return locale + "\u0000" + query.normalize("NFKC").toLocaleLowerCase("und");
}

function getCached(key: string): GeocodeLocation | null | undefined {
  const entry = geocodeCache.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt <= Date.now()) {
    geocodeCache.delete(key);
    return undefined;
  }
  geocodeCache.delete(key);
  geocodeCache.set(key, entry);
  return entry.location;
}

function cacheLocation(key: string, location: GeocodeLocation | null) {
  geocodeCache.delete(key);
  geocodeCache.set(key, { expiresAt: Date.now() + CACHE_TTL, location });
  if (geocodeCache.size > MAX_CACHE_ENTRIES) {
    const oldest = geocodeCache.keys().next().value;
    if (oldest !== undefined) geocodeCache.delete(oldest);
  }
}

function pumpQueue() {
  while (activeLookups < MAX_ACTIVE_LOOKUPS && requestQueue.length > 0) {
    const run = requestQueue.shift();
    if (run) run();
  }
}

function enqueueLookup<T>(work: () => Promise<T>): Promise<T> {
  if (activeLookups >= MAX_ACTIVE_LOOKUPS && requestQueue.length >= MAX_PENDING_LOOKUPS) {
    return Promise.reject(new GeocodeOverloadedError());
  }
  return new Promise<T>((resolve, reject) => {
    requestQueue.push(() => {
      activeLookups += 1;
      const now = performance.now();
      const startAt = Math.max(now, nextUpstreamStartAt);
      nextUpstreamStartAt = startAt + UPSTREAM_INTERVAL_MS;
      const delay = Math.max(0, startAt - now);
      void (async () => {
        try {
          if (delay > 0) await new Promise((done) => setTimeout(done, delay));
          resolve(await work());
        } catch (error) {
          reject(error);
        } finally {
          activeLookups -= 1;
          pumpQueue();
        }
      })();
    });
    pumpQueue();
  });
}

async function lookup(query: string, locale: string): Promise<GeocodeLocation | null> {
  const key = cacheKey(query, locale);
  const cached = getCached(key);
  if (cached !== undefined) return cached;

  return enqueueLookup(async () => {
    const secondCache = getCached(key);
    if (secondCache !== undefined) return secondCache;

    const config = getConfig();
    const endpoint = (process.env.KULHA_OSM_GEOCODER_URL ?? "https://nominatim.openstreetmap.org/search").replace(/\/+$/, "");
    const url = new URL(endpoint);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "1");
    url.searchParams.set("countrycodes", "ma");
    url.searchParams.set("q", query);

    const contact = clean(process.env.KULHA_GEOCODING_CONTACT, 160);
    const userAgent = `KULHA! public shop map (${config.appOrigin}${contact ? `; ${contact}` : ""})`;
    const response = await fetch(url, {
      headers: { Accept: "application/json", "Accept-Language": locale, "User-Agent": userAgent, Referer: config.appOrigin },
      cache: "no-store",
      signal: AbortSignal.timeout(9_000),
    });
    if (!response.ok) throw new Error(`OSM_GEOCODER_${response.status}`);
    const results = await response.json() as NominatimResult[];
    const first = Array.isArray(results) ? results[0] : undefined;
    const latitude = first ? Number(first.lat) : Number.NaN;
    const longitude = first ? Number(first.lon) : Number.NaN;
    const location = first && Number.isFinite(latitude) && latitude >= -90 && latitude <= 90
      && Number.isFinite(longitude) && longitude >= -180 && longitude <= 180
      ? {
          latitude,
          longitude,
          displayName: clean(first.display_name, 240),
          accuracy: accuracyOf(first),
        }
      : null;
    cacheLocation(key, location);
    return location;
  });
}

export function geocodeStateForTests() {
  return { cacheEntries: geocodeCache.size, queued: requestQueue.length, active: activeLookups };
}

export function cacheGeocodeResultForTests(query: string, locale: string, location: GeocodeLocation | null) {
  cacheLocation(cacheKey(query, locale), location);
}

export function resetGeocodeStateForTests() {
  geocodeCache.clear();
  requestQueue.splice(0, requestQueue.length);
  activeLookups = 0;
  nextUpstreamStartAt = 0;
}

export async function POST(request: NextRequest) {
  const config = getConfig();
  if (!isTrustedMutation(request.headers, config.appOrigin)) {
    return Response.json({ error: "ORIGIN_NOT_ALLOWED" }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }

  const raw = await request.text();
  if (!raw || new TextEncoder().encode(raw).byteLength > 2_048) {
    return Response.json({ error: "INVALID_REQUEST" }, { status: raw ? 413 : 400, headers: { "Cache-Control": "no-store" } });
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: "INVALID_REQUEST" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return Response.json({ error: "INVALID_REQUEST" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }

  const input = body as Record<string, unknown>;
  const address = clean(input.address, 180);
  const district = clean(input.district, 100);
  const city = clean(input.city, 100);
  const query = [address, district, city, "Morocco"].filter(Boolean).join(", ");
  if (!query || query.length > 420) {
    return Response.json({ error: "ADDRESS_REQUIRED" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }

  const localeValue = clean(input.locale, 5).toLowerCase();
  const locale = localeValue === "ar" ? "ar" : localeValue === "en" ? "en" : "fr";
  try {
    const location = await lookup(query, locale);
    return Response.json({ location }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof GeocodeOverloadedError) {
      return Response.json({ error: "GEOCODING_BUSY" }, {
        status: 503,
        headers: { "Cache-Control": "no-store", "Retry-After": "2" },
      });
    }
    return Response.json({ error: "GEOCODING_UNAVAILABLE" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

export type GeocodeLocation = {
  latitude: number;
  longitude: number;
  displayName: string;
  accuracy: "address" | "street" | "area";
};

const CACHE_TTL = 30 * 24 * 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 2000;
const geocodeCache = new Map<string, { expiresAt: number; location: GeocodeLocation | null }>();

export function createGeocodeCacheKey(query: string, locale: string) {
  return locale + "\u0000" + query.normalize("NFKC").toLocaleLowerCase("und");
}

export function getCachedGeocode(key: string): GeocodeLocation | null | undefined {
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

export function cacheGeocodeLocation(key: string, location: GeocodeLocation | null) {
  geocodeCache.delete(key);
  geocodeCache.set(key, { expiresAt: Date.now() + CACHE_TTL, location });
  if (geocodeCache.size > MAX_CACHE_ENTRIES) {
    const oldest = geocodeCache.keys().next().value;
    if (oldest !== undefined) geocodeCache.delete(oldest);
  }
}

export function cacheGeocodeResultForTests(query: string, locale: string, location: GeocodeLocation | null) {
  cacheGeocodeLocation(createGeocodeCacheKey(query, locale), location);
}

export function geocodeStateForTests() {
  return { cacheEntries: geocodeCache.size };
}

export function resetGeocodeStateForTests() {
  geocodeCache.clear();
}

export class GeocodeOverloadedError extends Error {
  constructor() {
    super("Geocoding capacity is temporarily full");
    this.name = "GeocodeOverloadedError";
  }
}

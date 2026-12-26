import type { NextRequest } from "next/server";
import { getConfig } from "@/lib/config";
import { isTrustedMutation } from "@/lib/security/origin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_ROUTE_COORDINATES = 8_000;

type RouteMode = "driving" | "walking";
// Public OSM routers are used for explicit route requests when a self-hosted profile is not
// available. Walking can use the public foot router by default; set KULHA_ROUTING_PUBLIC_FALLBACK=0
// to disable the public fallback (walking and driving) in production. The "driving" segment in the foot URL is the OSRM API path.
const PUBLIC_ROUTERS: Record<RouteMode, string[]> = {
  driving: [
    "https://routing.openstreetmap.de/routed-car/route/v1/driving",
    "https://router.project-osrm.org/route/v1/driving",
  ],
  walking: ["https://routing.openstreetmap.de/routed-foot/route/v1/driving"],
};

// Our own router answers fast or not at all; public routers are raced against each other.
const OWN_ROUTER_TIMEOUT_MS = 4_000;
const PUBLIC_ROUTER_TIMEOUT_MS = 5_000;
const REQUESTS_PER_MINUTE = 40;
const recent = new Map<string, { since: number; count: number }>();

// Stops one visitor from using this endpoint to hammer the routers. Per server instance.
function tooMany(client: string): boolean {
  const entry = recent.get(client);
  if (!entry || Date.now() - entry.since > 60_000) {
    if (recent.size > 5_000) recent.clear();
    recent.set(client, { since: Date.now(), count: 1 });
    return false;
  }
  entry.count += 1;
  return entry.count > REQUESTS_PER_MINUTE;
}
const CACHE_TTL_MS = 5 * 60_000;
const CACHE_MAX_ENTRIES = 200;

type RouteResult = { coordinates: [number, number][]; distanceMeters: number; durationSeconds: number };
const routeCache = new Map<string, { at: number; value: RouteResult }>();

type Coordinate = { latitude: number; longitude: number };
type OsrmRouteResponse = {
  code?: string;
  routes?: Array<{
    distance?: number;
    duration?: number;
    geometry?: { type?: string; coordinates?: unknown };
  }>;
};

function isCoordinate(value: unknown): value is Coordinate {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return typeof candidate.latitude === "number" && Number.isFinite(candidate.latitude)
    && candidate.latitude >= -90 && candidate.latitude <= 90
    && typeof candidate.longitude === "number" && Number.isFinite(candidate.longitude)
    && candidate.longitude >= -180 && candidate.longitude <= 180;
}

function simplifyCoordinates(value: unknown): [number, number][] | null {
  if (!Array.isArray(value) || value.length < 2 || value.length > 100_000) return null;
  const parsed: [number, number][] = [];
  for (const pair of value) {
    if (!Array.isArray(pair) || pair.length < 2) return null;
    const longitude = Number(pair[0]);
    const latitude = Number(pair[1]);
    if (!Number.isFinite(longitude) || !Number.isFinite(latitude)
      || longitude < -180 || longitude > 180 || latitude < -90 || latitude > 90) return null;
    parsed.push([longitude, latitude]);
  }
  if (parsed.length <= MAX_ROUTE_COORDINATES) return parsed;
  const stride = Math.ceil((parsed.length - 1) / (MAX_ROUTE_COORDINATES - 1));
  const sampled = parsed.filter((_, index) => index % stride === 0).slice(0, MAX_ROUTE_COORDINATES - 1);
  sampled.push(parsed[parsed.length - 1]);
  return sampled;
}

export async function POST(request: NextRequest) {
  const config = getConfig();
  if (!isTrustedMutation(request.headers, config.appOrigin)) {
    return Response.json({ error: "ORIGIN_NOT_ALLOWED" }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }

  const client = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (client && tooMany(client)) {
    return Response.json({ error: "TOO_MANY_REQUESTS" }, { status: 429, headers: { "Cache-Control": "no-store", "Retry-After": "60" } });
  }

  const raw = await request.text();
  if (!raw || raw.length > 2_048) {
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
  if (!isCoordinate(input.origin) || !isCoordinate(input.destination)) {
    return Response.json({ error: "INVALID_COORDINATES" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }

  const origin = input.origin;
  const destination = input.destination;
  const mode: RouteMode = input.mode === "walking" ? "walking" : "driving";
  const coords = `${origin.longitude},${origin.latitude};${destination.longitude},${destination.latitude}`;

  // ~11 m grid: the same walk/drive asked twice (or by a prefetch) is answered instantly.
  const cacheKey = `${mode}:${origin.latitude.toFixed(4)},${origin.longitude.toFixed(4)}>${destination.latitude.toFixed(4)},${destination.longitude.toFixed(4)}`;
  const cached = routeCache.get(cacheKey);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return routeResponse(cached.value);

  // 1) Your own router (private, fastest). 2) Public routers, tried one at a time (fair use of free servers).
  const own = mode === "walking"
    ? process.env.KULHA_ROUTING_FOOT_URL
    : (process.env.KULHA_ROUTING_URL ?? (process.env.NODE_ENV === "production" ? undefined : "http://127.0.0.1:5000/route/v1/driving"));
  let noRoute = false;

  if (own) {
    try {
      return routeResponse(remember(cacheKey, await queryRouter(own, coords, OWN_ROUTER_TIMEOUT_MS)));
    } catch (error) {
      if (error instanceof NoRouteError) noRoute = true;
    }
  }

  const allowPublicFallback = process.env.NODE_ENV !== "production"
    || process.env.KULHA_ROUTING_PUBLIC_FALLBACK !== "0";

  if (allowPublicFallback) {
    for (const base of PUBLIC_ROUTERS[mode]) {
      try {
        return routeResponse(remember(cacheKey, await queryRouter(base, coords, PUBLIC_ROUTER_TIMEOUT_MS)));
      } catch (error) {
        if (error instanceof NoRouteError) { noRoute = true; break; }
      }
    }
  }
  if (noRoute) return Response.json({ error: "NO_DRIVING_ROUTE" }, { status: 404, headers: { "Cache-Control": "no-store" } });
  return Response.json({ error: "ROUTING_UNAVAILABLE" }, { status: 503, headers: { "Cache-Control": "no-store" } });
}

class NoRouteError extends Error {}

function routeResponse(value: RouteResult): Response {
  return Response.json(value, { headers: { "Cache-Control": "private, no-store", "Vary": "Cookie" } });
}

function remember(key: string, value: RouteResult): RouteResult {
  if (routeCache.size >= CACHE_MAX_ENTRIES) routeCache.delete(routeCache.keys().next().value as string);
  routeCache.set(key, { at: Date.now(), value });
  return value;
}

async function queryRouter(base: string, coords: string, timeoutMs: number): Promise<RouteResult> {
  const upstream = await fetch(`${base.replace(/\/+$/, "")}/${coords}?overview=full&geometries=geojson&steps=false`, {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(timeoutMs),
  });
  // OSRM answers "no route" with HTTP 400, so read the body before judging the status.
  const payload = await upstream.json().catch(() => null) as OsrmRouteResponse | null;
  if (payload?.code === "NoRoute" || payload?.code === "NoSegment") throw new NoRouteError("NO_ROUTE");
  if (!upstream.ok || !payload) throw new Error(`ROUTER_${upstream.status}`);
  const selected = payload.code === "Ok" ? payload.routes?.[0] : undefined;
  const coordinates = simplifyCoordinates(selected?.geometry?.coordinates);
  const distanceMeters = Number(selected?.distance);
  const durationSeconds = Number(selected?.duration);
  if (!coordinates || !Number.isFinite(distanceMeters) || distanceMeters < 0
    || !Number.isFinite(durationSeconds) || durationSeconds < 0) {
    throw new NoRouteError("NO_ROUTE");
  }
  return { coordinates, distanceMeters, durationSeconds };
}

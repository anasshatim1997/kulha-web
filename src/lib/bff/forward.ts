import type { NextRequest, NextResponse } from "next/server";
import { backendRequest, BackendUnavailableError } from "@/lib/auth/backend";
import { ACCESS_COOKIE, REFRESH_COOKIE, applySessionCookies, clearSessionCookies } from "@/lib/auth/cookies";
import { refreshSession } from "@/lib/auth/refresh";
import type { SessionTokens } from "@/lib/auth/tokens";
import { getConfig } from "@/lib/config";
import { isTrustedMutation } from "@/lib/security/origin";
import { trustedProxyClientIp } from "@/lib/security/client-ip";
import { resolveBackendPath } from "./policy";
import { copyResponse, problemResponse } from "./responses";

const MAX_BODY_BYTES = 100_000;
const MAX_MULTIPART_BODY_BYTES = 10_600_000;

const METHODS = new Set(["GET", "POST", "PUT", "PATCH", "DELETE"]);

function accessTokenExpiresSoon(token: string): boolean {
  try {
    const payload = token.split(".")[1];
    if (!payload) return false;
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { exp?: unknown };
    return typeof claims.exp === "number" && claims.exp * 1000 - Date.now() <= 60_000;
  } catch {
    return false;
  }
}

/** Browser calls stay on this origin; access and refresh tokens remain in HttpOnly cookies. */
export async function forwardToBackend(request: NextRequest, segments: string[]): Promise<NextResponse> {
  const config = getConfig();
  const clientIp = trustedProxyClientIp(request.headers);
  const path = resolveBackendPath(segments);
  if (!path) return problemResponse(404, "Not found");
  if (!METHODS.has(request.method)) return problemResponse(405, "Method not allowed");

  const mutating = request.method !== "GET";
  if (mutating && !isTrustedMutation(request.headers, config.appOrigin)) {
    return problemResponse(403, "Forbidden", "Request origin not allowed.");
  }

  let body: string | ArrayBuffer | undefined;
  let contentType: string | undefined;
  if (mutating) {
    contentType = request.headers.get("content-type") ?? "application/json";
    body = contentType.toLowerCase().startsWith("multipart/form-data")
      ? await request.arrayBuffer()
      : await request.text();
    const bodySize = typeof body === "string" ? new TextEncoder().encode(body).byteLength : body.byteLength;
    const bodyLimit = contentType.toLowerCase().startsWith("multipart/form-data") ? MAX_MULTIPART_BODY_BYTES : MAX_BODY_BYTES;
    if (bodySize > bodyLimit) return problemResponse(413, "Request too large");
  }

  let accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  let refreshed: SessionTokens | undefined;
  let sessionEnded = false;
  let refreshUnavailable = false;

  const tryRefresh = async (): Promise<boolean> => {
    if (!refreshToken) return false;
    const result = await refreshSession(refreshToken, Date.now(), clientIp);
    if (result.status === "ok") {
      refreshed = result.tokens;
      accessToken = result.tokens.accessToken;
      return true;
    }
    if (result.status === "invalid") sessionEnded = true;
    if (result.status === "unavailable") refreshUnavailable = true;
    return false;
  };

  const forwardedHeaders: Record<string, string> = {};
  const idempotencyKey = request.headers.get("Idempotency-Key");
  if (idempotencyKey !== null) forwardedHeaders["Idempotency-Key"] = idempotencyKey;
  const correlationId = request.headers.get("X-Correlation-Id");
  if (correlationId !== null) forwardedHeaders["X-Correlation-Id"] = correlationId;
  const locale = request.headers.get("x-kulha-locale");
  if (locale === "fr" || locale === "en" || locale === "ar") {
    forwardedHeaders["Accept-Language"] = locale;
  }

  const call = () => backendRequest(`${path}${request.nextUrl.search}`, {
    method: request.method,
    body,
    contentType,
    accept: path.endsWith("/content") ? "*/*" : undefined,
    accessToken,
    clientIp,
    forwardedHeaders,
  });

  try {
    if (!accessToken || accessTokenExpiresSoon(accessToken)) {
      const refreshedNow = await tryRefresh();
      if (!refreshedNow && refreshUnavailable && !accessToken) {
        return problemResponse(503, "Session temporarily unavailable", "The session could not be refreshed. Please retry shortly.");
      }
    }
    let upstream = await call();
    if (upstream.status === 401 && accessToken && refreshToken && !refreshed) {
      if (await tryRefresh()) upstream = await call();
      else if (refreshUnavailable) {
        return problemResponse(503, "Session temporarily unavailable", "The session could not be refreshed. Please retry shortly.");
      }
    }

    const response = await copyResponse(upstream);
    if (refreshed) applySessionCookies(response, refreshed, config.secureCookies);
    else if (sessionEnded) clearSessionCookies(response, config.secureCookies);
    return response;
  } catch (error) {
    if (error instanceof BackendUnavailableError) {
      return problemResponse(502, "Service unavailable", "The server cannot be reached. Try again shortly.");
    }
    throw error;
  }
}

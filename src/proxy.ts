import { NextResponse, type NextRequest } from "next/server";
import { securityHeaders } from "@/lib/security/headers";
import { isCanonicalFrenchAuthPath } from "@/lib/navigation";
import { ACCESS_COOKIE, REFRESH_COOKIE, applySessionCookies, clearSessionCookies } from "@/lib/auth/cookies";
import { parseTokens, type SessionTokens } from "@/lib/auth/tokens";
import { getConfig } from "@/lib/config";

type RefreshResult =
  | { status: "ok"; tokens: SessionTokens }
  | { status: "invalid" }
  | { status: "unavailable" };

function secure(
  response: NextResponse,
  request: NextRequest,
  refreshedTokens?: SessionTokens,
  clearSession = false,
): NextResponse {
  for (const [name, value] of Object.entries(securityHeaders(
    process.env.NODE_ENV ?? "development",
    request.nextUrl.protocol,
    request.nextUrl.pathname,
  ))) {
    response.headers.set(name, value);
  }
  if (refreshedTokens) applySessionCookies(response, refreshedTokens, getConfig().secureCookies);
  else if (clearSession) clearSessionCookies(response, getConfig().secureCookies);
  return response;
}

function tokenNeedsRefresh(token?: string): boolean {
  if (!token) return true;
  const parts = token.split(".");
  if (parts.length !== 3 || !parts[1]) return true;
  try {
    const payload = parts[1].replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(parts[1].length / 4) * 4, "=");
    const claims = JSON.parse(atob(payload)) as { exp?: unknown };
    return typeof claims.exp !== "number" || !Number.isFinite(claims.exp) || claims.exp * 1000 <= Date.now() + 30_000;
  } catch {
    return true;
  }
}

async function refreshForProtectedPage(refreshToken: string): Promise<RefreshResult> {
  const config = getConfig();
  try {
    const response = await fetch(`${config.apiBaseUrl}/api/v1/auth/refresh`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (response.status === 400 || response.status === 401) return { status: "invalid" };
    if (response.status !== 200) return { status: "unavailable" };
    const tokens = parseTokens(await response.json().catch(() => null));
    return tokens ? { status: "ok", tokens } : { status: "unavailable" };
  } catch {
    return { status: "unavailable" };
  }
}

function updatedCookieHeader(request: NextRequest, tokens: SessionTokens): string {
  const cookies = request.cookies.getAll()
    .filter((cookie) => cookie.name !== ACCESS_COOKIE && cookie.name !== REFRESH_COOKIE)
    .map((cookie) => `${cookie.name}=${cookie.value}`);
  cookies.push(`${ACCESS_COOKIE}=${tokens.accessToken}`);
  cookies.push(`${REFRESH_COOKIE}=${tokens.refreshToken}`);
  return cookies.join("; ");
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  if (/^\/fr(?:\/|$)/.test(pathname)) {
    const target = request.nextUrl.clone();
    target.pathname = pathname.replace(/^\/fr(?=\/|$)/, "") || "/";
    return secure(NextResponse.redirect(target), request);
  }
  if (/^\/(?:ary|ary-latn)(?:\/|$)/.test(pathname)) {
    const target = request.nextUrl.clone();
    target.pathname = pathname.replace(/^\/(?:ary|ary-latn)(?=\/|$)/, "/ar") || "/ar";
    return secure(NextResponse.redirect(target), request);
  }

  const isAdminLoginPath = /^\/(?:(?:en|ar)\/)?admin\/login\/?$/.test(pathname);
  const protectedPath = !isAdminLoginPath && (/^\/(?:account|merchant|admin|reservations)(?:\/|$)/.test(pathname)
    || /^\/(?:en|ar)\/(?:account|merchant|reservations)(?:\/|$)/.test(pathname));
  const forwardedHeaders = new Headers(request.headers);
  let refreshedTokens: SessionTokens | undefined;

  if (protectedPath) {
    const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
    const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
    const prefix = pathname.startsWith("/en/") ? "/en" : pathname.startsWith("/ar/") ? "/ar" : "";
    const login = new URL(`${prefix}/login`, request.url);
    login.searchParams.set("next", pathname + request.nextUrl.search);

    if (!refreshToken) {
      return secure(NextResponse.redirect(login), request, undefined, Boolean(accessToken));
    }

    if (tokenNeedsRefresh(accessToken)) {
      const result = await refreshForProtectedPage(refreshToken);
      if (result.status === "invalid") {
        return secure(NextResponse.redirect(login), request, undefined, true);
      }
      if (result.status === "unavailable") {
        return secure(NextResponse.json(
          { title: "Session validation temporarily unavailable", status: 503 },
          { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "2" } },
        ), request);
      }
      refreshedTokens = result.tokens;
      forwardedHeaders.set("cookie", updatedCookieHeader(request, refreshedTokens));
    }
  }

  const requestedBffLocale = forwardedHeaders.get("x-kulha-locale");
  const bffLocale = pathname.startsWith("/api/bff/")
    && (requestedBffLocale === "fr" || requestedBffLocale === "en" || requestedBffLocale === "ar")
      ? requestedBffLocale
      : null;
  const pageLocale = bffLocale ?? (pathname === "/ar" || pathname.startsWith("/ar/")
    ? "ar"
    : pathname === "/en" || pathname.startsWith("/en/")
      ? "en"
      : "fr");
  forwardedHeaders.set("x-kulha-locale", pageLocale);

  const isLocalizedPath = /^\/(?:en|ar)(?:\/|$)/.test(pathname);
  const isInternalPath = /^\/(?:api|_next|_vercel)(?:\/|$)/.test(pathname);
  const isFilePath = /\.[^/]+$/.test(pathname);
  if (pathname !== "/" && !isLocalizedPath && !isInternalPath && !isFilePath && !isCanonicalFrenchAuthPath(pathname)) {
    const target = request.nextUrl.clone();
    target.pathname = `/fr${pathname}`;
    return secure(NextResponse.rewrite(target, { request: { headers: forwardedHeaders } }), request, refreshedTokens);
  }

  return secure(NextResponse.next({ request: { headers: forwardedHeaders } }), request, refreshedTokens);
}

export const config = { matcher: ["/:path*"] };

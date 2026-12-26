import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { jsonResponse, problem, setCookies, stubFetch } from "@/test/helpers";
import { proxy } from "./proxy";
import { resetRefreshCache } from "@/lib/auth/refresh";

const FRESH_TOKENS = {
  accessToken: "fresh-access",
  refreshToken: "fresh-refresh",
  tokenType: "Bearer",
  expiresIn: 600,
};

function jwtWithExpiry(exp: number) {
  const payload = Buffer.from(JSON.stringify({ exp })).toString("base64url");
  return `header.${payload}.signature`;
}

function pageRequest(accessToken: string, refreshToken = "valid-refresh") {
  return new NextRequest("http://localhost:3000/admin/dashboard", {
    headers: { cookie: `kulha_at=${accessToken}; kulha_rt=${refreshToken}` },
  });
}

describe("protected page session refresh", () => {
  afterEach(() => {
    resetRefreshCache();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("keeps default French public routes on their existing route paths", async () => {
    const response = await proxy(new NextRequest("http://localhost:3000/for-shops"));

    expect(response.status).toBe(200);
    expect(response.headers.get("x-middleware-rewrite")).toBeNull();
    expect(response.headers.get("x-middleware-next")).toBe("1");
    expect(response.headers.get("x-kulha-locale")).toBe("fr");
  });

  it("refreshes an expired access token on a localized admin route", async () => {
    const fetchMock = stubFetch();
    fetchMock.mockResolvedValueOnce(jsonResponse(FRESH_TOKENS));
    const token = jwtWithExpiry(Math.floor(Date.now() / 1000) - 30);
    const request = new NextRequest("http://localhost:3000/en/admin/dashboard", {
      headers: { cookie: `kulha_at=${token}; kulha_rt=valid-refresh` },
    });

    const response = await proxy(request);

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain("/api/v1/auth/refresh");
    expect(setCookies(response).join("\\n")).toContain("kulha_at=fresh-access");
  });

  it("refreshes an expired access token before the protected page is rendered", async () => {
    const fetchMock = stubFetch();
    fetchMock.mockResolvedValueOnce(jsonResponse(FRESH_TOKENS));

    const response = await proxy(pageRequest(jwtWithExpiry(Math.floor(Date.now() / 1000) - 30)));

    expect(response.status).toBe(200);
    expect(response.headers.get("x-middleware-rewrite")).toBeNull();
    expect(response.headers.get("x-middleware-next")).toBe("1");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain("/api/v1/auth/refresh");
    expect(setCookies(response).join("\n")).toContain("kulha_at=fresh-access");
    expect(setCookies(response).join("\n")).toContain("kulha_rt=fresh-refresh");
  });

  it("does not refresh an access token that is still valid", async () => {
    const fetchMock = stubFetch();
    const response = await proxy(pageRequest(jwtWithExpiry(Math.floor(Date.now() / 1000) + 600)));

    expect(response.status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(setCookies(response)).toEqual([]);
  });

  it("clears cookies and redirects when the refresh token is invalid", async () => {
    const fetchMock = stubFetch();
    fetchMock.mockResolvedValueOnce(problem(401, "Authentication failed"));

    const response = await proxy(pageRequest(jwtWithExpiry(1)));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toContain("/login");
    expect(setCookies(response).join("\n")).toContain("kulha_at=;");
    expect(setCookies(response).join("\n")).toContain("kulha_rt=;");
  });

  it("does not revoke the session or redirect to login when the API is unavailable", async () => {
    const fetchMock = stubFetch();
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));

    const response = await proxy(pageRequest(jwtWithExpiry(1)));

    expect(response.status).toBe(503);
    expect(response.headers.get("location")).toBeNull();
    expect(setCookies(response)).toEqual([]);
  });
});

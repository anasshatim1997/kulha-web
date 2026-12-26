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
const MAX_DOCUMENT_BODY_BYTES = 14_500_000;
const METHODS = new Set(["GET", "POST", "PUT", "PATCH", "DELETE"]);

type LimitedBody = { body: BodyInit; contentType?: string } | { tooLarge: true };

async function readLimitedBody(request: Request, maximumBytes: number): Promise<LimitedBody> {
  const contentLength = request.headers.get("content-length");
  if (contentLength && /^\d+$/.test(contentLength) && Number(contentLength) > maximumBytes) {
    return { tooLarge: true };
  }
  if (!request.body) return { body: "" };
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maximumBytes) {
        await reader.cancel("Request body exceeds the configured limit");
        return { tooLarge: true };
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const contentType = request.headers.get("content-type") ?? undefined;
  if (contentType?.toLowerCase().startsWith("multipart/form-data")) {
    const parts: ArrayBuffer[] = chunks.map((chunk) => {
      const part = new ArrayBuffer(chunk.byteLength);
      new Uint8Array(part).set(chunk);
      return part;
    });
    return { body: new Blob(parts, { type: contentType }), contentType };
  }
  const buffer = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    buffer.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { body: new TextDecoder().decode(buffer), contentType };
}

let activeDocumentUploads = 0;
const MAX_CONCURRENT_DOCUMENT_UPLOADS = 2;

function isDocumentUploadRoute(segments: string[], method: string) {
  return method === "POST"
    && segments.length === 5
    && segments[0] === "merchants"
    && segments[1] === "me"
    && segments[2] === "document-requests"
    && segments[4] === "documents";
}

function isMerchantDocumentUpload(request: NextRequest, segments: string[]) {
  return isDocumentUploadRoute(segments, request.method);
}

export async function forwardToBackend(request: NextRequest, segments: string[]): Promise<NextResponse> {
  const isDocumentUpload = isMerchantDocumentUpload(request, segments);
  if (isDocumentUpload && activeDocumentUploads >= MAX_CONCURRENT_DOCUMENT_UPLOADS) {
    const response = problemResponse(503, "Uploads temporarily busy");
    response.headers.set("Retry-After", "3");
    return response;
  }
  if (isDocumentUpload) activeDocumentUploads += 1;
  try {
    return await forwardToBackendInternal(request, segments);
  } finally {
    if (isDocumentUpload) activeDocumentUploads -= 1;
  }
}

async function forwardToBackendInternal(request: NextRequest, segments: string[]): Promise<NextResponse> {
  const config = getConfig();
  const clientIp = trustedProxyClientIp(request.headers);
  const path = resolveBackendPath(segments);
  if (!path) return problemResponse(404, "Not found");
  if (!METHODS.has(request.method)) return problemResponse(405, "Method not allowed");

  const mutating = request.method !== "GET";
  if (mutating && !isTrustedMutation(request.headers, config.appOrigin)) {
    return problemResponse(403, "Forbidden", "Request origin not allowed.");
  }

  let body: BodyInit | undefined;
  let bodyContentType: string | undefined;
  if (mutating) {
    const maxBodyBytes = isDocumentUploadRoute(segments, request.method) ? MAX_DOCUMENT_BODY_BYTES : MAX_BODY_BYTES;
    const limited = await readLimitedBody(request, maxBodyBytes);
    if ("tooLarge" in limited) return problemResponse(413, "Request too large");
    body = limited.body;
    bodyContentType = limited.contentType;
  }

  let accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  let refreshed: SessionTokens | undefined;
  let sessionEnded = false;

  const tryRefresh = async (): Promise<boolean> => {
    if (!refreshToken) return false;
    const result = await refreshSession(refreshToken, Date.now(), clientIp);
    if (result.status === "ok") {
      refreshed = result.tokens;
      accessToken = result.tokens.accessToken;
      return true;
    }
    if (result.status === "invalid") sessionEnded = true;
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
    contentType: bodyContentType,
    accessToken,
    clientIp,
    forwardedHeaders,
  });

  try {
    if (!accessToken) await tryRefresh();
    let upstream = await call();
    if (upstream.status === 401 && accessToken && refreshToken && !refreshed) {
      if (await tryRefresh()) upstream = await call();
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

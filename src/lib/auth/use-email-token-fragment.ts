"use client";

import { useEffect, useState } from "react";

const tokenPattern = /^[A-Za-z0-9_-]{24,200}$/;

export function parseEmailTokenFragment(hash: string): string | null {
  if (!hash.startsWith("#")) return null;
  const candidate = new URLSearchParams(hash.slice(1)).get("token");
  return candidate && tokenPattern.test(candidate) ? candidate : null;
}

export function parseEmailTokenLocation(hash: string, search: string): string | null {
  return parseEmailTokenFragment(hash)
    ?? new URLSearchParams(search).get("token")?.match(tokenPattern)?.[0]
    ?? null;
}

export function useEmailTokenFragment(): { token: string | null; ready: boolean } {
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const candidate = parseEmailTokenLocation(window.location.hash, window.location.search);
    /* eslint-disable react-hooks/set-state-in-effect */
    if (candidate) setToken(candidate);
    if (window.location.hash || new URLSearchParams(window.location.search).has("token")) {
      const url = new URL(window.location.href);
      url.searchParams.delete("token");
      url.hash = "";
      window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}`);
    }
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  return { token, ready };
}

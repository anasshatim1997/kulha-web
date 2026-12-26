"use client";

import { useEffect, useState } from "react";

export function parseEmailTokenFragment(hash: string): string | null {
  if (!hash.startsWith("#")) return null;
  const candidate = new URLSearchParams(hash.slice(1)).get("token");
  return candidate && /^[A-Za-z0-9_-]{24,200}$/.test(candidate) ? candidate : null;
}

export function useEmailTokenFragment(): { token: string | null; ready: boolean } {
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const candidate = parseEmailTokenFragment(window.location.hash);
    /* eslint-disable react-hooks/set-state-in-effect */
    if (candidate) setToken(candidate);
    if (window.location.hash) {
      window.history.replaceState(window.history.state, "", `${window.location.pathname}${window.location.search}`);
    }
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  return { token, ready };
}

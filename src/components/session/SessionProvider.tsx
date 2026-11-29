"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api, authApi, ApiError } from "@/lib/api/client";

export type Me = {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  emailVerified: boolean;
  roles: string[];
};

export type SessionState = { status: "loading" } | { status: "anonymous" } | { status: "authenticated"; user: Me };

type SessionValue = {
  state: SessionState;
  reload: () => Promise<Me | null>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionValue | null>(null);

function isUnauthenticated(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<SessionState>({ status: "loading" });
  const signingOutRef = useRef(false);

  useEffect(() => {
    if (state.status === "authenticated") signingOutRef.current = false;
  }, [state.status]);

  const reload = useCallback(async (): Promise<Me | null> => {
    try {
      const user = await api.get<Me>("/me");
      setState({ status: "authenticated", user });
      return user;
    } catch (error) {
      if (isUnauthenticated(error)) setState({ status: "anonymous" });
      return null;
    }
  }, []);

  const signOut = useCallback(async () => {
    if (signingOutRef.current) return;
    signingOutRef.current = true;
    try {
      await authApi.logout();
    } finally {
      setState({ status: "anonymous" });
      window.dispatchEvent(new Event("kulha:navigation-start"));
      router.replace("/");
    }
  }, [router]);

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    let attempts = 0;

    const load = async () => {
      try {
        const user = await api.get<Me>("/me");
        if (!cancelled) setState({ status: "authenticated", user });
      } catch (error) {
        if (cancelled) return;
        if (isUnauthenticated(error)) {
          setState({ status: "anonymous" });
          return;
        }
        attempts += 1;
        timer = window.setTimeout(load, Math.min(1000 * 2 ** Math.min(attempts, 4), 15000));
      }
    };

    void load();
    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (state.status !== "authenticated") return;
    const refresh = () => {
      if (document.visibilityState === "visible") void reload();
    };
    const interval = window.setInterval(refresh, 4 * 60 * 1000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [state.status, reload]);

  const value = useMemo(() => ({ state, reload, signOut }), [state, reload, signOut]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error("useSession must be used inside SessionProvider");
  return value;
}

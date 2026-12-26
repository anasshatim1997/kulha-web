"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, authApi } from "@/lib/api/client";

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

export function SessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<SessionState>({ status: "loading" });

  const reload = useCallback(async (): Promise<Me | null> => {
    try {
      const user = await api.get<Me>("/me");
      setState({ status: "authenticated", user });
      return user;
    } catch {
      setState({ status: "anonymous" });
      return null;
    }
  }, []);

  const signOut = useCallback(async () => {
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
    api
      .get<Me>("/me")
      .then((user) => {
        if (!cancelled) setState({ status: "authenticated", user });
      })
      .catch(() => {
        if (!cancelled) setState({ status: "anonymous" });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let handling = false;
    const handleEmailVerified = async () => {
      if (handling || !window.localStorage.getItem("kulha:email-verified")) return;
      handling = true;
      window.localStorage.removeItem("kulha:email-verified");
      const user = await reload();
      if (!user) {
        window.dispatchEvent(new Event("kulha:navigation-start"));
        router.replace("/login?verified=1");
        handling = false;
        return;
      }
      const savedNext = window.localStorage.getItem("kulha:after-verification-path");
      window.localStorage.removeItem("kulha:after-verification-path");
      const merchantDashboard = savedNext && /^\\/(?:en\\/|ar\\/)?merchant\\/dashboard$/.test(savedNext)
        ? savedNext
        : null;
      const destination = merchantDashboard ?? (user.roles.includes("MERCHANT") ? "/merchant/dashboard" : "/offers");
      window.dispatchEvent(new Event("kulha:navigation-start"));
      router.replace(destination);
      handling = false;
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key === "kulha:email-verified" && event.newValue) void handleEmailVerified();
    };
    const handleFocus = () => void handleEmailVerified();
    window.addEventListener("storage", handleStorage);
    window.addEventListener("focus", handleFocus);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("focus", handleFocus);
    };
  }, [reload, router]);

  const value = useMemo(() => ({ state, reload, signOut }), [state, reload, signOut]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error("useSession must be used inside SessionProvider");
  return value;
}

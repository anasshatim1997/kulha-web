import { useEffect } from "react";

 
export function useTick(
    setNow: (now: number) => void,
    intervalMs: number,
    enabled = true,
    resetKey?: unknown,
): void {
    useEffect(() => {
        if (!enabled || !Number.isFinite(intervalMs) || intervalMs <= 0) return;
        setNow(Date.now());
        const interval = window.setInterval(() => setNow(Date.now()), intervalMs);
        return () => window.clearInterval(interval);
    }, [setNow, intervalMs, enabled, resetKey]);
}
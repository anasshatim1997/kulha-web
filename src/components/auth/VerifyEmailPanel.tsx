"use client";

import { useEffect, useRef, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button, LinkButton } from "@/components/ui/Button";
import { ApiError, authApi } from "@/lib/api/client";
import { describeError } from "@/lib/api/errors";
import { messages } from "@/lib/i18n/messages";
import { ResendVerificationForm } from "./ResendVerificationForm";
import { useEmailTokenFragment } from "@/lib/auth/use-email-token-fragment";
import { useToast } from "@/components/feedback/ToastProvider";

const t = messages.auth.verify;

export function VerifyEmailPanel() {
  const { token, ready } = useEmailTokenFragment();
  const toast = useToast();
  const [status, setStatus] = useState<"idle" | "pending" | "done" | "signedIn" | "invalid">("idle");
  const [error, setError] = useState<string | null>(null);
  const attemptedToken = useRef<string | null>(null);

  useEffect(() => {
    if (!ready || !token || attemptedToken.current === token) return;
    attemptedToken.current = token;
    let cancelled = false;

    async function verify() {
      setStatus("pending");
      setError(null);
      try {
        const result = await authApi.verifyEmail(token);
        if (cancelled) return;
        if (result.signedIn) {
          setStatus("signedIn");
          window.localStorage.setItem("kulha:email-verified", String(Date.now()));
          toast.success({ title: t.doneSignedIn });
          return;
        }
        setStatus("done");
        toast.success({ title: t.done });
      } catch (e) {
        if (cancelled) return;
        if (e instanceof ApiError && e.status === 400) {
          setStatus("invalid");
        } else {
          setError(describeError(e));
          toast.error({ title: messages.errors.generic, description: describeError(e) });
          setStatus("idle");
          attemptedToken.current = null;
        }
      }
    }

    void verify();
    return () => {
      cancelled = true;
    };
  }, [ready, token, toast]);

  if (!ready || (token && status === "idle")) {
    return <p className="text-sm text-forest-600">{messages.common.loading}</p>;
  }

  if (!token) {
    return (
      <div className="space-y-5">
        <Alert tone="error">{t.missingToken}</Alert>
        <ResendVerificationForm />
      </div>
    );
  }

  if (status === "pending") {
    return <p className="text-sm text-forest-600">{t.submitting}</p>;
  }

  if (status === "signedIn") {
    return (
      <div className="space-y-5">
        <Alert tone="success">{t.doneSignedIn}</Alert>
        <LinkButton href="/offers" className="w-full">
          {t.continueToAccount}
        </LinkButton>
      </div>
    );
  }

  if (status === "done") {
    return (
      <div className="space-y-5">
        <Alert tone="success">{t.done}</Alert>
        <LinkButton href="/login" className="w-full">
          {messages.auth.login.submit}
        </LinkButton>
        <LinkButton href="/login?next=%2Fmerchant%2Fdashboard" variant="ghost" className="w-full">
          {t.merchantNext}
        </LinkButton>
      </div>
    );
  }

  if (status === "invalid") {
    return (
      <div className="space-y-5">
        <Alert tone="error">{t.invalid}</Alert>
        <ResendVerificationForm />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {error && <Alert tone="error">{error}</Alert>}
      <Button type="button" variant="accent" loading className="w-full">
        {t.submitting}
      </Button>
    </div>
  );
}

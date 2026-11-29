"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSession } from "@/components/session/SessionProvider";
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
  const router = useRouter();
  const { reload } = useSession();
  const [status, setStatus] = useState<"idle" | "pending" | "done" | "signedIn" | "invalid">("idle");
  const [error, setError] = useState<string | null>(null);
  const [destination, setDestination] = useState("/offers");

  if (!ready) {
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

  async function confirm() {
    setStatus("pending");
    setError(null);
    try {
      const result = await authApi.verifyEmail(token as string);
      if (result.signedIn) {
        const user = await reload();
        const savedNext = window.localStorage.getItem("kulha:after-verification-path");
        window.localStorage.removeItem("kulha:after-verification-path");
        const isMerchantApplication = savedNext && /^\/(?:en\/|ar\/)?merchant\/apply$/.test(savedNext);
        const isMerchantDashboard = savedNext && /^\/(?:en\/|ar\/)?merchant\/dashboard$/.test(savedNext);
        const next = isMerchantApplication || (isMerchantDashboard && user?.roles.some(role => ["MERCHANT", "MERCHANT_OWNER", "MERCHANT_STAFF"].includes(role)))
          ? savedNext as string
          : user?.roles.some(role => ["MERCHANT", "MERCHANT_OWNER", "MERCHANT_STAFF"].includes(role))
            ? "/merchant/dashboard"
            : "/offers";
        setDestination(next);
        setStatus("signedIn");
        toast.success({ title: t.doneSignedIn });
        window.dispatchEvent(new Event("kulha:navigation-start"));
        router.replace(next);
        return;
      }
      setStatus("done");
      toast.success({ title: t.done });
    } catch (e) {
      if (e instanceof ApiError && e.status === 400) {
        setStatus("invalid");
      } else {
        setError(describeError(e));
        toast.error({ title: messages.errors.generic, description: describeError(e) });
        setStatus("idle");
      }
    }
  }

  if (status === "signedIn") {
    return (
      <div className="space-y-5">
        <Alert tone="success">{t.doneSignedIn}</Alert>
        <LinkButton href={destination} className="w-full">
          {destination.includes("/merchant/") ? t.merchantNext : t.continueToAccount}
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
        <LinkButton href="/merchant/login" variant="ghost" className="w-full">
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
      <Button type="button" variant="accent" loading={status === "pending"} onClick={() => void confirm()} className="w-full">
        {status === "pending" ? t.submitting : t.submit}
      </Button>
    </div>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useSession } from "@/components/session/SessionProvider";
import { Button, LinkButton } from "@/components/ui/Button";
import { ApiError, api, authApi } from "@/lib/api/client";
import { describeError } from "@/lib/api/errors";
import { authCopy } from "@/lib/i18n/auth-copy";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { localeFromPath, localePath, resolveSignedInPath } from "@/lib/navigation";
import { ResendVerificationForm } from "./ResendVerificationForm";
import { useEmailTokenFragment } from "@/lib/auth/use-email-token-fragment";
import styles from "./VerifyEmail.module.css";

const STORAGE_KEY = "kulha:after-verification-path";

function Envelope() {
  return (
    <svg viewBox="0 0 112 88" fill="none" aria-hidden="true" className={styles.envelope}>
      <rect x="8" y="17" width="96" height="62" rx="13" fill="#fff1c7" stroke="#0a5638" strokeWidth="3" />
      <path d="m12 24 44 34 44-34" stroke="#0a5638" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="84" cy="22" r="17" fill="#7ec34a" stroke="#fffaf1" strokeWidth="4" />
      <path d="m76 22 5.5 5.5L92 16" stroke="#073324" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SuccessMark() {
  return <span className={styles.successMark} aria-hidden="true"><svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="28" fill="#7ec34a" /><path d="m18 32 9 9 20-21" stroke="#073324" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></svg></span>;
}

function subscribeToMerchantIntent(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getMerchantIntentSnapshot() {
  return Boolean(window.localStorage.getItem(STORAGE_KEY));
}

export function VerifyEmailPanel({ locale: localeProp }: { locale?: SiteLocale }) {
  const pathname = usePathname();
  const locale = localeProp ?? localeFromPath(pathname);
  const t = authCopy[locale].verify;
  const merchantPoints = authCopy[locale].merchantPoints;
  const { token, intent: linkIntent, ready } = useEmailTokenFragment();
  const router = useRouter();
  const { reload } = useSession();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [status, setStatus] = useState<"ready" | "confirming" | "signedIn" | "noSession" | "invalid">("ready");
  const storedMerchantIntent = useSyncExternalStore(subscribeToMerchantIntent, getMerchantIntentSnapshot, () => false);
  const merchantIntent = linkIntent === "merchant" || storedMerchantIntent;
  const [destination, setDestination] = useState(localePath(locale, "/offers"));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ready && status === "ready") headingRef.current?.focus();
  }, [ready, status]);

  useEffect(() => {
    if (status !== "signedIn") return;
    headingRef.current?.focus();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      window.dispatchEvent(new Event("kulha:navigation-start"));
      router.replace(destination);
      return;
    }
    const timer = window.setTimeout(() => {
      window.dispatchEvent(new Event("kulha:navigation-start"));
      router.replace(destination);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [status, destination, router]);

  useEffect(() => {
    if (status === "ready" || status === "confirming") return;
    headingRef.current?.focus();
  }, [status]);

  async function confirm() {
    if (!token || status === "confirming") return;
    setStatus("confirming");
    setError(null);
    let hasMerchantIntent = merchantIntent;
    try {
      const result = await authApi.verifyEmail(token);
      if (!hasMerchantIntent) {
        try {
          await api.get("/merchants/me");
          hasMerchantIntent = true;
        } catch {
          hasMerchantIntent = false;
        }
      }
      const user = result.signedIn ? await reload() : null;
      const next = resolveSignedInPath({ locale, roles: user?.roles ?? [], merchantIntent: hasMerchantIntent });
      setDestination(next);
      setStatus(result.signedIn ? "signedIn" : "noSession");
    } catch (cause) {
      if (cause instanceof ApiError && [400, 410].includes(cause.status)) {
        setStatus("invalid");
      } else {
        setError(describeError(cause));
        setStatus("ready");
      }
    } finally {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  }

  const merchantRail = merchantIntent && (status === "ready" || status === "confirming");
  const nextCopy = destination.includes("/merchant/apply") ? t.nextApplication : destination.includes("/merchant/dashboard") ? t.nextDashboard : t.nextBrowse;
  const signInHref = merchantIntent ? localePath(locale, "/merchant/login") : localePath(locale, "/login");

  if (!ready) return <main className={styles.page} dir={locale === "ar" ? "rtl" : "ltr"} lang={locale === "ar" ? "ar-MA" : locale}><section className={styles.card} aria-busy="true"><span className={styles.spinner} aria-hidden="true" /><p role="status">{t.loading}</p></section></main>;

  return (
    <main className={styles.page} dir={locale === "ar" ? "rtl" : "ltr"} lang={locale === "ar" ? "ar-MA" : locale}>
      <section className={`${styles.card} ${status === "invalid" ? styles.invalidCard : ""}`} aria-labelledby="verify-heading">
        <div className={styles.brandMark}><Image src="/brand/kulha-bag.png" alt="" width={88} height={80} priority /></div>
        <div className={styles.liveRegion} aria-live="polite" aria-atomic="true">
          {status === "ready" && !token && <>
            <Envelope />
            <p className={styles.kicker}>{t.kicker}</p>
            <h1 id="verify-heading" ref={headingRef} tabIndex={-1} className={styles.title}>{t.missingTitle}</h1>
            <p className={styles.body}>{t.missingBody}</p>
            <div className={styles.resend}><ResendVerificationForm locale={locale} /></div>
            <Link className={styles.quietLink} href={localePath(locale, "/login")}>{t.backToSignIn}</Link>
          </>}
          {(status === "ready" || status === "confirming") && token && <>
            <Envelope />
            <p className={styles.kicker}>{t.kicker}</p>
            <h1 id="verify-heading" ref={headingRef} tabIndex={-1} className={styles.title}>{t.readyTitle}</h1>
            <p className={styles.body}>{t.readyBody}</p>
            {merchantRail && <ol className={styles.rail} aria-label={locale === "ar" ? "خطوات انضمام المتجر" : locale === "en" ? "Shop onboarding steps" : "Étapes d’inscription du commerce"}>{merchantPoints.map((point, index) => <li key={point} className={index === 1 ? styles.activeStep : ""}><span>{index + 1}</span><span>{point}</span></li>)}</ol>}
            {error && <p className={styles.error} role="alert">{error}</p>}
            <Button type="button" onClick={() => void confirm()} className={styles.primary} loading={status === "confirming"} aria-busy={status === "confirming"}>{status === "confirming" ? t.confirming : t.confirm}</Button>
          </>}
          {status === "signedIn" && <div className={styles.successState}>
            <SuccessMark />
            <h1 id="verify-heading" ref={headingRef} tabIndex={-1} className={styles.title}>{t.successTitle}</h1>
            <p className={styles.body}>{nextCopy}</p>
            <LinkButton href={destination} className={styles.primary}>{t.continueNow}</LinkButton>
          </div>}
          {status === "noSession" && <div className={styles.successState}>
            <SuccessMark />
            <h1 id="verify-heading" ref={headingRef} tabIndex={-1} className={styles.title}>{t.successTitle}</h1>
            <p className={styles.body}>{nextCopy}</p>
            <LinkButton href={signInHref} className={styles.primary}>{t.signIn}</LinkButton>
          </div>}
          {status === "invalid" && <>
            <span className={styles.invalidIcon} aria-hidden="true">!</span>
            <p className={styles.kicker}>{t.kicker}</p>
            <h1 id="verify-heading" ref={headingRef} tabIndex={-1} className={styles.title}>{t.invalidTitle}</h1>
            <p className={styles.body}>{t.invalidBody}</p>
            <div className={styles.resend}><ResendVerificationForm locale={locale} /></div>
            <Link className={styles.quietLink} href={signInHref}>{t.backToSignIn}</Link>
          </>}
        </div>
      </section>
    </main>
  );
}

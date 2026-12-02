import Link from "next/link";
import { groupWeek, parseWeek } from "@/lib/merchant/opening-hours";
import type { merchantCopy } from "@/lib/i18n/merchant-copy";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { localePath } from "@/lib/navigation";
import styles from "./ShopSetup.module.css";
import MerchantDocumentCenter from "@/components/merchant/MerchantDocumentCenter";

type Copy = (typeof merchantCopy)[SiteLocale];

/** The part of a merchant record this screen reads. The application panel's record is assignable to it. */
export type PendingMerchant = {
    name: string;
    businessType: keyof Copy["types"];
    city: string;
    district: string | null;
    address: string;
    phone: string;
    openingHours: string;
    decisionReason: string | null;
    status: keyof Copy["statuses"];
};

type Props = {
    locale: SiteLocale;
    merchant: PendingMerchant;
    t: Copy;
};

function text(locale: SiteLocale, en: string, fr: string, ar: string) {
    return locale === "en" ? en : locale === "ar" ? ar : fr;
}

/** Opening hours are drawn on a 06:00 to 24:00 line, the same scale as the "week at a glance" in the form. */
const TIMELINE_START = 6 * 60;
const TIMELINE_END = 24 * 60;

function minutes(time: string): number {
    const match = /^(\d{1,2}):(\d{2})/.exec(time);
    return match ? Number(match[1]) * 60 + Number(match[2]) : 0;
}

function barGeometry(from: string, to: string) {
    const start = Math.min(Math.max(minutes(from), TIMELINE_START), TIMELINE_END);
    const end = Math.min(Math.max(minutes(to), TIMELINE_START), TIMELINE_END);
    const span = TIMELINE_END - TIMELINE_START;
    return { left: ((start - TIMELINE_START) / span) * 100, width: Math.max(((end - start) / span) * 100, 2) };
}

function CheckIcon() {
    return (
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
    );
}

function ClockIcon() {
    return (
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 7.5V12l3 2" />
        </svg>
    );
}

function BackLink({ href, label, className }: { href: string; label: string; className: string }) {
    return (
        <Link href={href} className={className}>
            <svg className={styles.backIcon} viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m15 5-7 7 7 7" />
            </svg>
            {label}
        </Link>
    );
}

function Hours({ openingHours, t }: { openingHours: string; t: Copy }) {
    const week = parseWeek(openingHours);
    // Hours written before the weekly picker existed are shown exactly as they were saved.
    if (!week) return <p className={styles.hoursRaw}>{openingHours}</p>;
    return (
        <ul className={styles.hoursList}>
            {groupWeek(week).map((group) => {
                const days = group.from === group.to ? t.daysShort[group.from] : `${t.daysShort[group.from]}–${t.daysShort[group.to]}`;
                const bar = group.open ? barGeometry(group.opens, group.closes) : null;
                return (
                    <li key={`${group.from}-${group.to}`} className={styles.hoursItem}>
                        <span className={styles.hoursDays}>{days}</span>
                        <div className={styles.hoursTrack} aria-hidden="true">
                            {bar && <span className={styles.hoursBar} style={{ left: `${bar.left}%`, width: `${bar.width}%` }} />}
                        </div>
                        {group.open
                            ? <bdi dir="ltr" className={styles.hoursTime}>{group.opens}–{group.closes}</bdi>
                            : <span className={styles.hoursClosed}>{t.hoursClosed}</span>}
                    </li>
                );
            })}
        </ul>
    );
}

/** What a shop owner sees after sending an application: where it stands, what happens next, and what was sent. */
export function PendingReview({ locale, merchant, t }: Props) {
    const suspended = merchant.status === "SUSPENDED";
    const accountHref = localePath(locale, "/account");
    const initial = Array.from(merchant.name.trim())[0]?.toLocaleUpperCase() ?? "K";
    // "Use my location" fills the district into the address as well, so repeating it would only add a line.
    const district = merchant.district?.trim() ?? "";
    const showDistrict = district !== "" && !merchant.address.toLocaleLowerCase().includes(district.toLocaleLowerCase());
    const place = [merchant.city, showDistrict ? district : ""].filter(Boolean).join(locale === "ar" ? "، " : ", ");
    const reason = merchant.decisionReason
        ? <p className={suspended ? styles.noticeReason : styles.statusReason}><strong>{t.reason}:</strong> {merchant.decisionReason}</p>
        : null;

    const steps = [
        { key: "send", title: t.trackSend, body: t.trackSendBody, className: styles.journeyDone, hint: text(locale, "Done", "Terminé", "مكتمل") },
        { key: "review", title: t.trackReview, body: t.trackReviewBody, className: styles.journeyCurrent, hint: null },
        { key: "publish", title: t.trackPublish, body: t.trackPublishBody, className: styles.journeyUpcoming, hint: text(locale, "Coming next", "À venir", "قادم") },
    ] as const;

    return (
        <div className={`${styles.page} ${styles.pendingPage}`} dir={locale === "ar" ? "rtl" : "ltr"} data-testid="merchant-pending">
            <header className={styles.head}>
                <h1>{suspended ? t.suspendedTitle : t.pendingTitle}</h1>
                <p>{suspended ? t.suspendedBody : t.pendingBody}</p>
            </header>

                                    <aside className={`${styles.aside} ${styles.shopOverview}`} aria-label={text(locale, "Business details", "Informations du commerce", "معلومات المتجر")}>
                                        <section className={styles.summary} aria-labelledby="merchant-pending-title">
                                            <span className={styles.summaryEyebrow}>{text(locale, "YOUR SHOP", "VOTRE COMMERCE", "متجرك")}</span>
                                            <div className={styles.summaryHead}>
                                                <span className={styles.avatar} aria-hidden="true">{initial}</span>
                                                <div className={styles.summaryId}>
                                                    <h2 id="merchant-pending-title" className={styles.summaryName}>{merchant.name}</h2>
                                                    <span className={styles.typeTag}>{t.types[merchant.businessType]}</span>
                                                </div>
                                            </div>
                                            <dl className={styles.facts}>
                                                <div className={styles.fact}>
                                                    <dt>{t.address}</dt>
                                                    <dd>{merchant.address}{place && <span className={styles.factSub}>{place}</span>}</dd>
                                                </div>
                                                <div className={styles.fact}><dt>{t.phone}</dt><dd><bdi dir="ltr">{merchant.phone}</bdi></dd></div>
                                                <div className={styles.fact}><dt>{t.openingHours}</dt><dd><Hours openingHours={merchant.openingHours} t={t} /></dd></div>
                                            </dl>
                                        </section>
                                    </aside>

            <div className={styles.layout}>
                {suspended ? (
                    <section className={styles.noticeCard} aria-label={t.suspendedTitle}>
                        <span className={styles.noticePill}>{t.statuses.SUSPENDED}</span>
                        {reason}
                        <BackLink href={accountHref} label={t.workspaceBack} className={styles.back} />
                    </section>
                ) : (
                    <>
                        <div className={styles.pendingMain}>
                            <section className={styles.statusCard} aria-labelledby="merchant-progress-title">

                                    <div className={styles.statusHead}>
                                        <div>
                                            <span className={styles.statusEyebrow}>{text(locale, "YOUR APPLICATION JOURNEY", "VOTRE PARCOURS", "مراحل طلبك")}</span>
                                            <h2 id="merchant-progress-title">{text(locale, "Your application steps", "Les étapes de votre inscription", "مراحل تسجيلك")}</h2>
                                        </div>
                                        <span className={styles.statusPill}>{t.statuses[merchant.status]}</span>
                                    </div>
                                    {reason}
                                    <ol className={styles.journey}>
                                        {steps.map((step) => (
                                            <li key={step.key} className={`${styles.journeyStep} ${step.className}`} aria-current={step.key === "review" ? "step" : undefined}>
                                                <span className={styles.journeyMarker} aria-hidden="true">
                                                    {step.key === "send" ? <CheckIcon /> : step.key === "review" ? <ClockIcon /> : null}
                                                </span>
                                                <div className={styles.journeyText}>
                                                    <strong>{step.title}{step.hint && <span className={styles.srOnly}> ({step.hint})</span>}</strong>
                                                    <span>{step.body}</span>
                                                </div>
                                            </li>
                                        ))}
                                    </ol>

                                    <div className={styles.statusFoot}>
                                        <p className={styles.liveNote} role="status">
                                            {text(
                                                locale,
                                                "Updates are checked automatically.",
                                                "Les mises à jour sont vérifiées automatiquement.",
                                                "يتم التحقق من التحديثات تلقائياً.",
                                            )}
                                        </p>
                                        <BackLink href={accountHref} label={t.workspaceBack} className={styles.ghostBack} />
                                    </div>
                                </section>
                            <div className={styles.uploadPane}>
                                <MerchantDocumentCenter locale={locale} compact />
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
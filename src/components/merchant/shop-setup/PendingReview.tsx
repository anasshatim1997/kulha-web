"use client";

import Link from "next/link";
import { useState } from "react";
import type { merchantCopy } from "@/lib/i18n/merchant-copy";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { localePath } from "@/lib/navigation";
import { documentsCopy } from "../documents/documents-copy";
import { formatDateTime } from "../documents/format";
import { buildSlots, isOutstanding } from "../documents/model";
import { ProgressCard } from "../documents/ProgressCard";
import { RequestsCard } from "../documents/RequestsCard";
import { MessageCard, ShopCard } from "../documents/SideCards";
import { useDocumentRequests } from "../documents/useDocumentRequests";
import { formatList } from "../documents/format";
import styles from "../documents/documents.module.css";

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
    createdAt: string;
    updatedAt?: string | null;
};

type Props = {
    locale: SiteLocale;
    merchant: PendingMerchant;
    t: Copy;
    /** Opens the application form again so the shop owner can correct their details. */
    onEdit?: () => void;
};

/**
 * What a shop owner sees after sending an application. Two faces of one page:
 * nothing asked → progress of the review; the team asked for documents → what to send, and their message.
 */
export function PendingReview({ locale, merchant, t, onEdit }: Props) {
    const copy = documentsCopy[locale];
    const { requests, failed, retry, submit } = useDocumentRequests();
    const [justSent, setJustSent] = useState(false);
    const suspended = merchant.status === "SUSPENDED";
    const infoRequired = merchant.status === "INFO_REQUIRED";
    const slots = requests ? buildSlots(requests) : null;
    const outstanding = slots ? slots.filter(isOutstanding) : [];
    const asked = outstanding.length > 0;
    const reason = merchant.decisionReason?.trim() || null;

    const latest = [merchant.updatedAt ?? merchant.createdAt, ...(requests ?? []).map((item) => item.createdAt)]
        .map((value) => Date.parse(value))
        .filter((value) => !Number.isNaN(value))
        .reduce((max, value) => Math.max(max, value), 0);
    const updatedAt = new Date(latest || Date.parse(merchant.createdAt)).toISOString();

    const head = suspended
        ? { title: t.suspendedTitle, lead: t.suspendedBody, pill: t.statuses.SUSPENDED, tone: "danger" }
        : asked
            ? { title: copy.actionTitle, lead: copy.actionLead(outstanding.length), pill: copy.actionPill(outstanding.length), tone: "action" }
            : infoRequired
                ? { title: t.infoRequiredTitle, lead: t.infoRequiredBody, pill: copy.infoPill, tone: "action" }
                : { title: copy.reviewTitle, lead: copy.reviewLead, pill: copy.reviewPill, tone: "review" };

    const messageText = reason
        ?? copy.messageFallback(formatList(outstanding.map((slot) => copy.fullTitle[slot.type]), locale));
    const messageTime = formatDateTime(
        new Date(outstanding.reduce((max, slot) => Math.max(max, Date.parse(slot.request.createdAt)), 0) || Date.parse(merchant.createdAt)).toISOString(),
        locale,
    );

    return (
        <div className={styles.page} dir={locale === "ar" ? "rtl" : "ltr"} data-testid="merchant-pending">
            <header className={styles.pageHead}>
                <div>
                    <span className={styles.eyebrow}>{copy.eyebrow}</span>
                    <h1>{head.title}</h1>
                    <p>{head.lead}</p>
                </div>
                <span className={styles.pill} data-tone={head.tone}>{head.pill}</span>
            </header>

            <div className={styles.grid} data-has-message={asked}>
                {suspended ? (
                    <section className={`${styles.card} ${styles.main}`} aria-label={t.suspendedTitle}>
                        <div className={styles.cardBody}>
                            <div className={styles.callout} data-tone="danger">
                                <div>
                                    <strong>{t.statuses.SUSPENDED}</strong>
                                    <p>{reason ? `${t.reason} : ${reason}` : copy.suspendedNote}</p>
                                </div>
                                <Link href={localePath(locale, "/account")} className={styles.secondary}>{copy.backAccount}</Link>
                            </div>
                        </div>
                    </section>
                ) : asked && slots ? (
                    <>
                        <RequestsCard locale={locale} slots={slots} onSubmit={async (slot, file, onProgress) => { await submit(slot, file, onProgress); setJustSent(true); }} />
                        <MessageCard locale={locale} message={messageText} time={messageTime} />
                    </>
                ) : (
                    <ProgressCard
                        locale={locale}
                        sentAt={merchant.createdAt}
                        updatedAt={updatedAt}
                        slots={slots}
                        failed={failed}
                        onRetry={retry}
                        justSent={justSent}
                        infoReason={infoRequired ? reason ?? t.infoRequiredBody : null}
                        onEdit={onEdit}
                        shopName={merchant.name}
                    />
                )}
                <ShopCard locale={locale} t={t} merchant={merchant} onEdit={suspended ? undefined : onEdit} />
            </div>
        </div>
    );
}
"use client";

import { useState } from "react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { documentsCopy } from "./documents-copy";
import { formatDate } from "./format";
import { ArrowIcon, CheckIcon, HelpIcon } from "./icons";
import { HelpPanel } from "./HelpPanel";
import { helpCopy } from "./help-copy";
import { isReceived, type Slot } from "./model";
import styles from "./documents.module.css";
import helpStyles from "./help.module.css";

type Props = {
    locale: SiteLocale;
    sentAt: string;
    updatedAt: string;
    slots: Slot[] | null;
    failed: boolean;
    onRetry: () => void;
    justSent: boolean;
    /** When the team asked for corrected details instead of documents. */
    infoReason: string | null;
    onEdit?: () => void;
    /** Shown in the help panel so the shop owner sees which application they are asking about. */
    shopName?: string;
};

/** "Suivi de votre dossier": where the application stands when nothing is asked of the shop owner. */
export function ProgressCard({ locale, sentAt, updatedAt, slots, failed, onRetry, justSent, infoReason, onEdit, shopName }: Props) {
    const copy = documentsCopy[locale];
    const help = helpCopy[locale];
    const [helpOpen, setHelpOpen] = useState(false);
    const steps = [
        { title: copy.steps.sent, sub: formatDate(sentAt, locale), state: "done" },
        { title: copy.steps.review, sub: copy.steps.reviewState, state: "current" },
        { title: copy.steps.decision, sub: copy.steps.decisionState, state: "next" },
        { title: copy.steps.publish, sub: copy.steps.publishState, state: "next" },
    ] as const;

    return (
        <section className={`${styles.card} ${styles.main}`} aria-labelledby="tracking-title">
            <header className={styles.cardHead}><h2 id="tracking-title">{copy.trackingTitle}</h2></header>
            <div className={styles.cardBody}>
                <ol className={styles.stepper}>
                    {steps.map((step, index) => (
                        <li key={step.title} className={styles.stepItem} data-state={step.state} aria-current={step.state === "current" ? "step" : undefined}>
                            <span className={styles.stepDot} aria-hidden="true">{step.state === "done" ? <CheckIcon size={14} /> : index + 1}</span>
                            <strong>{step.title}<span className="sr-only"> ({step.state === "done" ? copy.stepDone : step.state === "current" ? copy.stepCurrent : ""})</span></strong>
                            <small>{step.sub}</small>
                        </li>
                    ))}
                </ol>

                <dl className={styles.stats}>
                    <div><dt>{copy.statResponse}</dt><dd>{copy.statResponseValue}</dd></div>
                    <div><dt>{copy.statRequested}</dt><dd>{slots ? slots.length : "–"}</dd></div>
                    <div><dt>{copy.statUpdated}</dt><dd>{formatDate(updatedAt, locale)}</dd></div>
                </dl>

                {failed && !slots ? (
                    <div className={styles.callout} data-tone="danger" role="alert">
                        <div><strong>{copy.loadError}</strong></div>
                        <button type="button" className={styles.secondary} onClick={onRetry}>{copy.retry}</button>
                    </div>
                ) : !slots ? (
                    <div className={styles.skeleton} aria-busy="true" aria-label={copy.loading}><span /></div>
                ) : infoReason ? (
                    <div className={styles.callout} data-tone="warn">
                        <div><strong>{copy.infoBoxTitle}</strong><p>{infoReason}</p></div>
                        {onEdit && <button type="button" className={styles.primary} onClick={onEdit}>{copy.editInfo}</button>}
                    </div>
                ) : slots.length === 0 ? (
                    <div className={styles.callout} data-tone="ok">
                        <span className={styles.calloutIcon} aria-hidden="true"><CheckIcon size={16} /></span>
                        <div><strong>{copy.noneTitle}</strong><p>{copy.noneBody}</p></div>
                    </div>
                ) : (
                    <>
                        <div className={styles.callout} data-tone="ok" role={justSent ? "status" : undefined}>
                            <span className={styles.calloutIcon} aria-hidden="true"><CheckIcon size={16} /></span>
                            <div><strong>{justSent ? copy.sentTitle : copy.receivedTitle}</strong><p>{justSent ? copy.sentBody : copy.receivedBody}</p></div>
                        </div>
                        <ul className={styles.doneList}>
                            {slots.map((slot) => (
                                <li key={slot.key}>
                                    <span>{copy.fullTitle[slot.type]}</span>
                                    <span className={styles.badge} data-tone="done"><CheckIcon size={12} />{isReceived(slot) && slot.state === "verified" ? copy.verifiedBadge : copy.receivedBadge}</span>
                                </li>
                            ))}
                        </ul>
                    </>
                )}
            </div>
            <footer className={styles.cardFoot}>
                <button type="button" className={helpStyles.helpTrigger} onClick={() => setHelpOpen(true)} aria-haspopup="dialog" aria-expanded={helpOpen}>
                    <span className={helpStyles.helpIcon}><HelpIcon size={18} /></span>
                    <span className={helpStyles.helpText}>{copy.question}</span>
                    <span className={helpStyles.helpAction}>{help.trigger}<ArrowIcon size={15} /></span>
                </button>
            </footer>
            <HelpPanel locale={locale} open={helpOpen} onClose={() => setHelpOpen(false)} shopName={shopName} sentAt={sentAt} onEdit={onEdit} />
        </section>
    );
}
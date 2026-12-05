"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { supportEmail, supportMailto, supportWhatsAppLink, supportWhatsAppUrl } from "@/lib/support";
import { formatDate } from "./format";
import { ChatIcon, CloseIcon, HelpIcon, MailIcon } from "./icons";
import { helpCopy, type HelpTopic } from "./help-copy";
import styles from "./help.module.css";

type Props = {
    locale: SiteLocale;
    open: boolean;
    onClose: () => void;
    shopName?: string;
    /** ISO date the application was sent. */
    sentAt: string;
    /** Opens the application form so the shop owner can correct their details. */
    onEdit?: () => void;
};

const TOPICS: HelpTopic[] = ["delay", "documents", "details", "other"];
const FOCUSABLE = 'a[href], button:not(:disabled), textarea, input, summary, [tabindex]:not([tabindex="-1"])';

/**
 * Side panel behind "Une question sur votre dossier ?": the dossier at a glance, quick answers,
 * and a way to write to the team. Rendered in a portal so no card can clip it.
 */
export function HelpPanel({ locale, open, onClose, shopName, sentAt, onEdit }: Props) {
    const copy = helpCopy[locale];
    const titleId = useId();
    const drawerRef = useRef<HTMLElement>(null);
    const closeRef = useRef<HTMLButtonElement>(null);
    const [topic, setTopic] = useState<HelpTopic>("delay");
    const [message, setMessage] = useState("");

    useEffect(() => {
        if (!open) return;
        const opener = document.activeElement as HTMLElement | null;
        const overflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        closeRef.current?.focus();
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") { event.stopPropagation(); onClose(); return; }
            if (event.key !== "Tab" || !drawerRef.current) return;
            const items = Array.from(drawerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
            if (items.length === 0) return;
            const first = items[0];
            const last = items[items.length - 1];
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
            else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        };
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = overflow;
            opener?.focus?.();
        };
    }, [open, onClose]);

    if (!open || typeof document === "undefined") return null;

    const shop = shopName?.trim() || "—";
    const sent = formatDate(sentAt, locale);
    const text = message.trim();
    const canSend = text.length >= 5;
    const mailHref = supportMailto(copy.mailSubject(shop, copy.topics[topic]), copy.mailBody(text, shop, sent));
    const whatsappHref = supportWhatsAppLink(`${copy.topics[topic]} · ${shop}\n\n${text}`);

    return createPortal(
        <div className={styles.layer} dir={locale === "ar" ? "rtl" : "ltr"}>
            <div className={styles.backdrop} onClick={onClose} aria-hidden="true" />
            <aside ref={drawerRef} className={styles.drawer} role="dialog" aria-modal="true" aria-labelledby={titleId} data-testid="merchant-help">
                <header className={styles.head}>
                    <span className={styles.headIcon} aria-hidden="true"><HelpIcon size={22} /></span>
                    <div className={styles.headText}>
                        <h2 id={titleId}>{copy.title}</h2>
                        <p>{copy.lead}</p>
                    </div>
                    <button ref={closeRef} type="button" className={styles.close} onClick={onClose} aria-label={copy.close}><CloseIcon size={18} /></button>
                </header>

                <div className={styles.body}>
                    <div className={styles.recap}>
                        <span className={styles.recapAvatar} aria-hidden="true">{shop.slice(0, 1).toLocaleUpperCase(locale)}</span>
                        <div>
                            <strong>{shop}</strong>
                            <span>{copy.recapSent(sent)}</span>
                        </div>
                    </div>

                    <section aria-labelledby={`${titleId}-faq`}>
                        <h3 id={`${titleId}-faq`} className={styles.sectionTitle}>{copy.faqTitle}</h3>
                        <div className={styles.faq}>
                            {copy.faq.map((item) => (
                                <details key={item.q} className={styles.faqItem}>
                                    <summary>{item.q}</summary>
                                    <p>{item.a}</p>
                                </details>
                            ))}
                        </div>
                        {onEdit && <button type="button" className={styles.editLink} onClick={() => { onClose(); onEdit(); }}>{copy.editInfo}</button>}
                    </section>

                    <section aria-labelledby={`${titleId}-contact`} className={styles.contact}>
                        <h3 id={`${titleId}-contact`} className={styles.sectionTitle}>{copy.contactTitle}</h3>
                        <fieldset className={styles.topics}>
                            <legend>{copy.topicLabel}</legend>
                            {TOPICS.map((value) => (
                                <label key={value} className={styles.topic}>
                                    <input type="radio" name="help-topic" value={value} checked={topic === value} onChange={() => setTopic(value)} />
                                    <span>{copy.topics[value]}</span>
                                </label>
                            ))}
                        </fieldset>
                        <label className={styles.field}>
                            <span>{copy.messageLabel}</span>
                            <textarea rows={5} maxLength={1500} value={message} onChange={(event) => setMessage(event.target.value)} placeholder={copy.messagePlaceholder} />
                        </label>
                        <p className={styles.hint}>{copy.messageHint}</p>

                        {mailHref || whatsappHref ? (
                            <div className={styles.actions}>
                                {mailHref && supportEmail && (
                                    <button type="button" className={styles.primary} disabled={!canSend} onClick={() => { window.location.href = mailHref; }}>
                                        <MailIcon size={17} />{copy.sendEmail}
                                    </button>
                                )}
                                {whatsappHref && supportWhatsAppUrl && (
                                    <button type="button" className={styles.secondary} disabled={!canSend} onClick={() => window.open(whatsappHref, "_blank", "noopener,noreferrer")}>
                                        <ChatIcon size={17} />{copy.sendWhatsApp}
                                    </button>
                                )}
                            </div>
                        ) : (
                            <p className={styles.noChannel} role="note">{copy.noChannel}</p>
                        )}
                    </section>
                </div>

                <footer className={styles.foot}>{copy.replyTime}</footer>
            </aside>
        </div>,
        document.body,
    );
}
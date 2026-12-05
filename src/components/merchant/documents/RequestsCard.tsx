"use client";

import { useState } from "react";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { documentsCopy } from "./documents-copy";
import { dueTone, formatDate, formatList } from "./format";
import { CheckIcon } from "./icons";
import { emptyFiles, hasSides, isComplete, isOutstanding, isReceived, missingSides, type DocFiles, type Slot } from "./model";
import { imagesToPdf } from "./pdf";
import { UploadSlot } from "./UploadSlot";
import styles from "./documents.module.css";

type Props = {
    locale: SiteLocale;
    slots: Slot[];
    onSubmit: (slot: Slot, file: File, onProgress: (ratio: number) => void) => Promise<void>;
};

/** "Pièces demandées": one row per document the team asked for, and a single button to send them. */
export function RequestsCard({ locale, slots, onSubmit }: Props) {
    const copy = documentsCopy[locale];
    const [files, setFiles] = useState<Record<string, DocFiles>>({});
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [busyKey, setBusyKey] = useState<string | null>(null);
    const [progress, setProgress] = useState(0);
    const [batch, setBatch] = useState<{ done: number; total: number } | null>(null);

    const outstanding = slots.filter(isOutstanding);
    const receivedCount = slots.filter(isReceived).length;
    const filesOf = (slot: Slot) => files[slot.key] ?? emptyFiles(slot);
    const ready = outstanding.filter((slot) => isComplete(slot, files[slot.key]));

    function update(slot: Slot, patch: Partial<DocFiles>) {
        setFiles((current) => ({ ...current, [slot.key]: { ...(current[slot.key] ?? emptyFiles(slot)), ...patch } }));
        setErrors((current) => ({ ...current, [slot.key]: "" }));
    }

    function fail(slot: Slot, message: string) {
        setErrors((current) => ({ ...current, [slot.key]: message }));
    }

    const missing = outstanding.flatMap((slot) => {
        const name = copy.missingName[slot.type];
        const current = filesOf(slot);
        if (isComplete(slot, files[slot.key])) return [];
        if (hasSides(slot) && current.split) return [`${name} (${missingSides(slot, files[slot.key]).map((side) => copy.sideWord[side]).join(", ")})`];
        return [name];
    });

    async function sendAll() {
        if (batch) return;
        const queue = [...ready];
        let done = 0;
        setBatch({ done, total: queue.length });
        for (const slot of queue) {
            const current = filesOf(slot);
            setBusyKey(slot.key);
            setProgress(0);
            try {
                const upload = hasSides(slot) && current.split
                    ? await imagesToPdf([current.recto as File, current.verso as File], "cnie-recto-verso.pdf")
                    : (current.single as File);
                await onSubmit(slot, upload, setProgress);
                done += 1;
                setBatch({ done, total: queue.length });
                setFiles((all) => { const next = { ...all }; delete next[slot.key]; return next; });
            } catch {
                fail(slot, copy.errorUpload);
            }
        }
        setBusyKey(null);
        setBatch(null);
    }

    return (
        <section className={`${styles.card} ${styles.main}`} aria-labelledby="requests-title">
            <header className={styles.cardHead}>
                <h2 id="requests-title">{copy.requestsTitle}</h2>
                <span className={styles.countChip} data-complete={outstanding.length === 0}>{copy.receivedCount(receivedCount, slots.length)}</span>
            </header>

            <ul className={styles.requestList}>
                {slots.map((slot) => {
                    const open = isOutstanding(slot);
                    const current = filesOf(slot);
                    const busy = busyKey === slot.key;
                    const split = hasSides(slot) && current.split;
                    const tone = open ? dueTone(slot.request.dueAt) : null;
                    const badge = slot.state === "redo"
                        ? { text: copy.redoBadge, tone: "redo" }
                        : slot.state === "todo" ? { text: copy.toSend, tone: "todo" }
                            : { text: slot.state === "verified" ? copy.verifiedBadge : copy.receivedBadge, tone: "done" };
                    return (
                        <li key={slot.key} className={styles.request} data-open={open}>
                            <div className={styles.requestHead}>
                                <h3>{copy.fullTitle[slot.type]}</h3>
                                <span className={styles.badge} data-tone={badge.tone}>{!open && <CheckIcon size={12} />}{badge.text}</span>
                            </div>
                            {open && (
                                <>
                                    <p className={styles.requestHint}>{slot.request.description || copy.hint[slot.type]}</p>
                                    {slot.request.dueAt && (
                                        <p className={styles.due} data-due={tone}>
                                            {copy.dueBy(formatDate(slot.request.dueAt, locale, false))}{tone === "late" ? ` · ${copy.overdue}` : tone === "soon" ? ` · ${copy.dueSoon}` : ""}
                                        </p>
                                    )}
                                    <div className={styles.slots} data-split={split}>
                                        {split ? (
                                            <>
                                                <UploadSlot locale={locale} copy={copy} label={copy.recto} action={copy.add} icon="camera" imagesOnly file={current.recto} disabled={busy} onPick={(file) => update(slot, { recto: file })} onClear={() => update(slot, { recto: null })} onError={(message) => fail(slot, message)} />
                                                <UploadSlot locale={locale} copy={copy} label={copy.verso} action={copy.add} icon="camera" imagesOnly file={current.verso} disabled={busy} onPick={(file) => update(slot, { verso: file })} onClear={() => update(slot, { verso: null })} onError={(message) => fail(slot, message)} />
                                            </>
                                        ) : (
                                            <UploadSlot locale={locale} copy={copy} label={copy.formats} action={copy.chooseFile} icon="upload" file={current.single} disabled={busy} onPick={(file) => update(slot, { single: file })} onClear={() => update(slot, { single: null })} onError={(message) => fail(slot, message)} />
                                        )}
                                    </div>
                                    {hasSides(slot) && !busy && (
                                        <button type="button" className={styles.textButton} onClick={() => update(slot, { split: !current.split })}>
                                            {split ? copy.singleFile : copy.separateSides}
                                        </button>
                                    )}
                                    {busy && (
                                        <span className={styles.progress} role="progressbar" aria-label={copy.sending(batch?.done ?? 0, batch?.total ?? 1)} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
                                            <i style={{ width: `${Math.max(6, Math.round(progress * 100))}%` }} />
                                        </span>
                                    )}
                                    {errors[slot.key] && <p className={styles.error} role="alert">{errors[slot.key]}</p>}
                                </>
                            )}
                        </li>
                    );
                })}
            </ul>

            <footer className={styles.cardFoot}>
                <p className={styles.footText} role="status">
                    {batch ? copy.sending(Math.min(batch.done + 1, batch.total), batch.total) : missing.length > 0 ? copy.missing(formatList(missing, locale)) : copy.ready}
                </p>
                <button type="button" className={styles.primary} disabled={ready.length === 0 || batch !== null} onClick={() => void sendAll()}>
                    {copy.sendTeam}
                </button>
            </footer>
        </section>
    );
}

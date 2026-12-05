"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";
import Image from "next/image";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import type { DocumentsCopy } from "./documents-copy";
import { formatSize } from "./format";
import { CameraIcon, UploadIcon } from "./icons";
import { validateFile } from "./model";
import styles from "./documents.module.css";

type Props = {
    locale: SiteLocale;
    copy: DocumentsCopy;
    /** Left-hand text while empty, and the small tag once a file is in. */
    label: string;
    action: string;
    icon: "camera" | "upload";
    /** Photos only: used for the two sides of an identity card, which are merged into one PDF. */
    imagesOnly?: boolean;
    file: File | null;
    disabled?: boolean;
    onPick: (file: File) => void;
    onClear: () => void;
    onError: (message: string) => void;
};

function Thumb({ file }: { file: File }) {
    const [preview, setPreview] = useState<{ file: File; url: string } | null>(null);
    const isImage = file.type.startsWith("image/");
    useEffect(() => {
        if (!isImage) return;
        const next = URL.createObjectURL(file);
        const commit = window.setTimeout(() => setPreview({ file, url: next }), 0);
        return () => {
            window.clearTimeout(commit);
            URL.revokeObjectURL(next);
        };
    }, [file, isImage]);
    const currentPreview = preview?.file === file ? preview.url : null;
    return (
        <span className={styles.thumb} aria-hidden="true">
            {isImage && currentPreview ? <Image src={currentPreview} alt="" width={38} height={38} unoptimized /> : isImage ? null : "PDF"}
        </span>
    );
}

/** One dashed drop target: click to browse, or drop a file on it. */
export function UploadSlot({ locale, copy, label, action, icon, imagesOnly = false, file, disabled = false, onPick, onClear, onError }: Props) {
    const input = useRef<HTMLInputElement>(null);
    const [dragging, setDragging] = useState(false);

    function accept(candidate: File | undefined) {
        if (!candidate || disabled) return;
        const problem = validateFile(candidate, imagesOnly);
        if (problem === "size") return onError(copy.errorTooLarge);
        if (problem === "type") return onError(imagesOnly ? copy.errorImageType : copy.errorType);
        onPick(candidate);
    }

    return (
        <div
            className={styles.slot}
            data-filled={Boolean(file)}
            data-dragging={dragging}
            data-disabled={disabled}
            onDragEnter={(event: DragEvent) => { event.preventDefault(); if (!disabled) setDragging(true); }}
            onDragOver={(event: DragEvent) => event.preventDefault()}
            onDragLeave={(event: DragEvent) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); }}
            onDrop={(event: DragEvent) => { event.preventDefault(); setDragging(false); accept(event.dataTransfer.files?.[0]); }}
        >
            <input
                ref={input}
                type="file"
                hidden
                tabIndex={-1}
                accept={imagesOnly ? "image/jpeg,image/png" : "image/jpeg,image/png,application/pdf"}
                onChange={(event) => { accept(event.target.files?.[0]); event.target.value = ""; }}
            />
            {file ? (
                <>
                    <Thumb file={file} />
                    <span className={styles.slotName}>
                        <strong title={file.name}>{file.name}</strong>
                        <small>{label} · {formatSize(file.size, locale, copy)}</small>
                    </span>
                    {!disabled && (
                        <span className={styles.slotActions}>
                            <button type="button" className={styles.linkButton} onClick={onClear}>{copy.remove}</button>
                        </span>
                    )}
                </>
            ) : (
                <button type="button" className={styles.slotButton} disabled={disabled} onClick={() => input.current?.click()} aria-label={`${label} — ${action}`}>
                    <span className={styles.slotLabel}>{dragging ? copy.dropHere : label}</span>
                    <span className={styles.slotAction}>{icon === "camera" ? <CameraIcon /> : <UploadIcon />}{action}</span>
                </button>
            )}
        </div>
    );
}

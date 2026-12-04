"use client";

import { useCallback, useEffect, useState } from "react";
import type { DocumentRequest, Slot } from "./model";

const REQUESTS_URL = "/api/bff/merchants/me/document-requests";

async function fetchRequests(): Promise<DocumentRequest[]> {
    const response = await fetch(REQUESTS_URL, { cache: "no-store" });
    if (!response.ok) throw new Error("load");
    const payload: unknown = await response.json();
    return Array.isArray(payload) ? (payload as DocumentRequest[]) : [];
}

/** multipart upload with progress; fetch cannot report how much of the file has left the device. */
function sendFile(url: string, file: File, onProgress: (ratio: number) => void): Promise<void> {
    return new Promise((resolve, reject) => {
        const request = new XMLHttpRequest();
        request.open("POST", url);
        request.upload.onprogress = (event) => {
            if (event.lengthComputable && event.total > 0) onProgress(event.loaded / event.total);
        };
        request.onload = () => (request.status >= 200 && request.status < 300 ? resolve() : reject(new Error("upload")));
        request.onerror = () => reject(new Error("network"));
        request.ontimeout = () => reject(new Error("network"));
        const body = new FormData();
        body.append("file", file);
        request.send(body);
    });
}

/**
 * The shop owner's document requests, plus the one action they can take on them: send a file.
 * `requests` stays null until the first answer so screens can tell "loading" from "nothing asked".
 */
export function useDocumentRequests() {
    const [requests, setRequests] = useState<DocumentRequest[] | null>(null);
    const [failed, setFailed] = useState(false);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let active = true;
        fetchRequests()
            .then((list) => { if (active) { setRequests(list); setFailed(false); } })
            .catch(() => { if (active) setFailed(true); });
        return () => { active = false; };
    }, [attempt]);

    const retry = useCallback(() => {
        setFailed(false);
        setAttempt((value) => value + 1);
    }, []);

    /** Sends one file for a document the team asked for, then reloads the list. */
    const submit = useCallback(async (slot: Slot, file: File, onProgress: (ratio: number) => void) => {
        await sendFile(`${REQUESTS_URL}/${slot.request.id}/documents`, file, onProgress);
        setRequests(await fetchRequests());
    }, []);

    return { requests, failed, retry, submit };
}

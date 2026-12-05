"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api/client";
import type { DocumentRequest, Slot } from "./model";

type ApiRequirement = {
    id: string;
    code: string;
    instructions: string | null;
    requestMessage: string | null;
    dueAt: string | null;
    status: "REQUESTED" | "SUBMITTED" | "ACCEPTED";
    requestedAt: string | null;
    uploadedAt: string | null;
    reviewedAt: string | null;
};

export type TeamDocumentMessage = {
    message: string;
    authorFirstName: string;
    createdAt: string;
};

const REQUESTS_PATH = "/merchants/me/documents";
const MESSAGE_PATH = "/merchants/me/document-message";

function toDocumentRequest(item: ApiRequirement): DocumentRequest {
    return {
        id: item.id,
        documentType: item.code,
        description: item.instructions?.trim() || item.requestMessage?.trim() || "",
        dueAt: item.dueAt,
        status: item.status === "ACCEPTED" ? "VERIFIED" : item.status,
        createdAt: item.requestedAt ?? item.uploadedAt ?? item.reviewedAt ?? new Date(0).toISOString(),
    };
}

async function fetchRequests(): Promise<DocumentRequest[]> {
    const payload = await api.get<ApiRequirement[]>(REQUESTS_PATH);
    return Array.isArray(payload) ? payload.map(toDocumentRequest) : [];
}

async function fetchTeamMessage(): Promise<TeamDocumentMessage | null> {
    try {
        return (await api.get<TeamDocumentMessage | undefined>(MESSAGE_PATH)) ?? null;
    } catch {
        // A missing or temporarily unavailable optional message must not hide document requests.
        return null;
    }
}

function encodeBase64(file: File): Promise<string> {
    return file.arrayBuffer().then((buffer) => {
        const bytes = new Uint8Array(buffer);
        let binary = "";
        const chunkSize = 0x8000;
        for (let offset = 0; offset < bytes.length; offset += chunkSize) {
            binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
        }
        return btoa(binary);
    });
}

/** Sends the backend JSON upload contract while retaining real browser upload progress. */
async function sendFile(requirementId: string, file: File, onProgress: (ratio: number) => void): Promise<void> {
    const contentBase64 = await encodeBase64(file);
    await new Promise<void>((resolve, reject) => {
        const request = new XMLHttpRequest();
        request.open("POST", "/api/bff" + REQUESTS_PATH + "/" + requirementId + "/upload");
        request.withCredentials = true;
        request.timeout = 60000;
        request.setRequestHeader("Content-Type", "application/json");
        const locale = window.location.pathname.match(/^\/(en|ar)(?:\/|$)/)?.[1] ?? "fr";
        request.setRequestHeader("x-kulha-locale", locale);
        request.upload.onprogress = (event) => {
            if (event.lengthComputable && event.total > 0) onProgress(event.loaded / event.total);
        };
        request.onload = () => {
            if (request.status >= 200 && request.status < 300) resolve();
            else reject(new Error("upload"));
        };
        request.onerror = () => reject(new Error("network"));
        request.ontimeout = () => reject(new Error("network"));
        request.send(JSON.stringify({ fileName: file.name, contentType: file.type, contentBase64 }));
    });
}

/**
 * The shop owner's document requests, plus the one action they can take on them.
 * requests stays null until the first answer so screens can distinguish loading from an empty list.
 */
export function useDocumentRequests() {
    const [requests, setRequests] = useState<DocumentRequest[] | null>(null);
    const [teamMessage, setTeamMessage] = useState<TeamDocumentMessage | null>(null);
    const [failed, setFailed] = useState(false);
    const [attempt, setAttempt] = useState(0);

    const fetchDocumentData = useCallback(() => Promise.all([fetchRequests(), fetchTeamMessage()]), []);

    const refresh = useCallback(async () => {
        try {
            const [list, message] = await fetchDocumentData();
            setRequests(list);
            setTeamMessage(message);
            setFailed(false);
        } catch {
            setFailed(true);
        }
    }, [fetchDocumentData]);

    useEffect(() => {
        let active = true;
        fetchDocumentData().then(([list, message]) => {
            if (!active) return;
            setRequests(list);
            setTeamMessage(message);
            setFailed(false);
        }).catch(() => {
            if (active) setFailed(true);
        });
        return () => { active = false; };
    }, [attempt, fetchDocumentData]);

    const retry = useCallback(() => {
        setFailed(false);
        setAttempt((value) => value + 1);
    }, []);

    /** Uploads one explicitly requested document, then reloads the server's authoritative list. */
    const submit = useCallback(async (slot: Slot, file: File, onProgress: (ratio: number) => void) => {
        await sendFile(slot.request.id, file, onProgress);
        await refresh();
    }, [refresh]);

    return { requests, teamMessage, failed, retry, submit };
}

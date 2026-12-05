/** Pure data rules for the merchant documents flow. No React in here, so they are easy to test. */

export type DocType = "CNIE" | "RC" | "ICE" | "PATENT" | "OTHER";

export type DocumentRequest = {
    id: string;
    documentType: string;
    description: string;
    dueAt: string | null;
    status: string;
    createdAt: string;
};

/** todo: asked, nothing sent yet · redo: the team asked for a new copy · received: waiting for review. */
export type SlotState = "todo" | "redo" | "received" | "verified";

/** One document the team asked for. Nothing is shown that the team did not ask for. */
export type Slot = {
    key: string;
    type: DocType;
    request: DocumentRequest;
    state: SlotState;
};

export const MAX_BYTES = 10 * 1024 * 1024;
export const ACCEPTED_TYPES = ["image/jpeg", "image/png", "application/pdf"] as const;
export const IMAGE_TYPES = ["image/jpeg", "image/png"] as const;

const KNOWN: DocType[] = ["CNIE", "RC", "ICE", "PATENT"];

function normalizeType(value: string): DocType {
    return KNOWN.find((type) => type === value) ?? "OTHER";
}

function stateOf(status: string): SlotState | "closed" {
    switch (status) {
        case "REQUESTED": return "todo";
        case "REUPLOAD_REQUIRED": return "redo";
        case "SUBMITTED": return "received";
        case "VERIFIED": return "verified";
        default: return "closed";
    }
}

/** An open request beats a received one. Newest first inside a group. */
function rank(request: DocumentRequest): number {
    const state = stateOf(request.status);
    return state === "todo" || state === "redo" ? 0 : 1;
}

/**
 * One slot per asked document. When the same type was asked more than once (a new copy after a
 * rejected one), the open request wins. Requests the team closed are left out.
 */
export function buildSlots(requests: DocumentRequest[]): Slot[] {
    const open = requests.filter((item) => stateOf(item.status) !== "closed");
    const slots: Slot[] = [];
    for (const type of KNOWN) {
        const best = open
            .filter((item) => normalizeType(item.documentType) === type)
            .sort((a, b) => rank(a) - rank(b) || Date.parse(b.createdAt) - Date.parse(a.createdAt))[0];
        if (best) slots.push({ key: type, type, request: best, state: stateOf(best.status) as SlotState });
    }
    const extras = open
        .filter((item) => normalizeType(item.documentType) === "OTHER")
        .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
    for (const request of extras) slots.push({ key: `OTHER:${request.id}`, type: "OTHER", request, state: stateOf(request.status) as SlotState });
    // Keep the team's own order: oldest request first.
    return slots.sort((a, b) => Date.parse(a.request.createdAt) - Date.parse(b.request.createdAt));
}

/** A document the shop owner still has to send. */
export function isOutstanding(slot: Slot): boolean {
    return slot.state === "todo" || slot.state === "redo";
}

export function isReceived(slot: Slot): boolean {
    return slot.state === "received" || slot.state === "verified";
}

export function validateFile(file: File, images = false): "type" | "size" | null {
    const allowed: readonly string[] = images ? IMAGE_TYPES : ACCEPTED_TYPES;
    if (!allowed.includes(file.type)) return "type";
    if (file.size > MAX_BYTES) return "size";
    return null;
}

export type DocFiles = { single: File | null; recto: File | null; verso: File | null; split: boolean };

/** The identity card is the only document with two sides. */
export function hasSides(slot: Slot): boolean {
    return slot.type === "CNIE";
}

export const emptyFiles = (slot: Slot): DocFiles => ({ single: null, recto: null, verso: null, split: hasSides(slot) });

export function isComplete(slot: Slot, files: DocFiles | undefined): boolean {
    const current = files ?? emptyFiles(slot);
    return hasSides(slot) && current.split ? Boolean(current.recto && current.verso) : Boolean(current.single);
}

/** What is still missing for one document, e.g. `["verso"]` or `[]` when only one file is expected. */
export function missingSides(slot: Slot, files: DocFiles | undefined): ("recto" | "verso")[] {
    const current = files ?? emptyFiles(slot);
    if (!hasSides(slot) || !current.split) return [];
    return (["recto", "verso"] as const).filter((side) => !current[side]);
}

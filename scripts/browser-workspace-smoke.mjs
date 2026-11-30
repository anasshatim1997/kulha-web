import {createServer} from "node:http";
import {createServer as createNetServer} from "node:net";
import {spawn, spawnSync} from "node:child_process";
import {mkdirSync, realpathSync} from "node:fs";
import {dirname, join} from "node:path";
import {pathToFileURL} from "node:url";

// Pick a free port for the Next.js app so a stale `next start` on 3000 can never be tested by accident.
// Set SMOKE_APP_PORT to force a specific port.
async function getFreePort(preferred) {
    return new Promise((resolve, reject) => {
        const probe = createNetServer();
        probe.once("error", error => reject(new Error(
            `Port ${preferred || "(auto)"} is unavailable: ${error.message}. Stop whatever is using it or unset SMOKE_APP_PORT.`)));
        probe.listen(preferred, "0.0.0.0", () => {
            const { port } = probe.address();
            probe.close(() => resolve(port));
        });
    });
}

const port = await getFreePort(Number(process.env.SMOKE_APP_PORT ?? 0));
const requestedApiPort = Number(process.env.SMOKE_API_PORT ?? 0);
if (!Number.isInteger(requestedApiPort) || requestedApiPort < 0 || requestedApiPort > 65535) {
    throw new Error("SMOKE_API_PORT must be a valid TCP port between 0 and 65535.");
}
let apiPort;
const origin = `http://127.0.0.1:${port}`;
const actorId = "00000000-0000-4000-8000-000000000001";
const customerId = "00000000-0000-4000-8000-000000000002";
const now = new Date();
const pickupStart = new Date(now.getTime() + 60 * 60 * 1000).toISOString();
const pickupEnd = new Date(now.getTime() + 2 * 60 * 60 * 1000).toISOString();
const requests = [];
let staff = [];
let merchantStatus = "PENDING";
let merchantApplication = null;
const merchantEventSubscribers = new Set();
let offerStatus = "PUBLISHED";
let caseStatus = "OPEN";

const merchant = {
    id: "00000000-0000-4000-8000-000000000101", ownerUserId: customerId,
    ownerEmail: "owner@kulha.test", name: "Boulangerie Test", businessType: "BAKERY",
    address: "12 Avenue Hassan II", city: "Casablanca", phone: "+212600000001",
    openingHours: "08:00–18:00", status: merchantStatus, decisionReason: null, createdAt: now.toISOString(),
};
const offer = {
    id: "00000000-0000-4000-8000-000000000102", title: "Panier du fournil",
    shopName: "Boulangerie Test", city: "Casablanca", priceMinor: 4000, originalPriceMinor: 8000,
    quantityTotal: 10, quantityReserved: 2, allergensStatus: "UNKNOWN", allergens: null,
    foodNotes: "Prepared today", status: offerStatus, reportedCount: 2,
    pickupStart, pickupEnd, imageUrl: null,
};
const moderationOffers = Array.from({ length: 14 }, (_, index) => ({
    id: `00000000-0000-4000-8000-${String(102 + index).padStart(12, "0")}`,
    title: index === 0 ? "Panier du fournil" : index === 1 ? "Family breakfast basket with assorted bakery items, fresh fruit and detailed allergen information" : `Basket selection ${index + 1}`,
    shopName: "Boulangerie Test", city: "Casablanca", priceMinor: 4000 + index * 100,
    originalPriceMinor: 8000 + index * 100, quantityTotal: 10, quantityReserved: 2,
    allergensStatus: index % 3 === 0 || index === 1 ? "UNKNOWN" : "DECLARED", allergens: index % 3 === 0 || index === 1 ? null : "Wheat",
    foodNotes: "Prepared today", status: "PUBLISHED", reportedCount: index % 3 === 0 ? 2 : 0,
    pickupStart, pickupEnd, imageUrl: null,
}));

const supportCase = {
    id: "00000000-0000-4000-8000-000000000103", reference: "SUP-2026-0001",
    category: "FOOD_SAFETY", subject: "Allergen information needs review",
    description: "Customer asks about allergen information.", priority: "HIGH", status: caseStatus,
    customerUserId: customerId, customerLabel: "Customer ·••• 002",
    merchantId: merchant.id, merchantName: merchant.name, offerId: offer.id,
    offerTitle: offer.title, reservationReference: "KULHA-SMOKE-001", assignedTo: actorId,
    assigneeName: "Support Agent", hiddenOffer: false, createdAt: now.toISOString(),
    updatedAt: now.toISOString(), resolvedAt: null,
};
const ownDocumentRequests = [];
const adminDocumentRequests = [];
const merchantRows = [
    merchant,
    { ...merchant, id: "00000000-0000-4000-8000-000000000117", name: "Épicerie Atlas", businessType: "GROCERY", ownerEmail: "atlas@kulha.test", city: "Rabat", status: "PENDING" },
    { ...merchant, id: "00000000-0000-4000-8000-000000000118", name: "Pâtisserie Zayna", businessType: "PASTRY", ownerEmail: "zayna@kulha.test", city: "Marrakech", status: "PENDING" },
    ...[
        ["00000000-0000-4000-8000-000000000111", "Épicerie de la Place", "GROCERY", "Rabat", "owner2@kulha.test", "14 Rue des Consuls"],
        ["00000000-0000-4000-8000-000000000112", "Pâtisserie Nour", "BAKERY", "Marrakech", "owner3@kulha.test", "8 Avenue Mohammed V"],
        ["00000000-0000-4000-8000-000000000113", "Primeur Atlas", "GROCERY", "Agadir", "owner4@kulha.test", "22 Boulevard Hassan II"],
    ].map(([id, name, businessType, city, ownerEmail, address], index) => ({
        ...merchant, id, name, businessType, city, ownerEmail, address,
        phone: `+21260000000${index + 2}`, status: "PENDING",
        createdAt: new Date(now.getTime() - (index + 1) * 86400000).toISOString(),
    })),
];
const supportCases = [
    supportCase,
    { ...supportCase, id: "00000000-0000-4000-8000-000000000121", reference: "SUP-2026-0002", category: "RESERVATION", subject: "Reservation pickup window mismatch", priority: "MEDIUM" },
    { ...supportCase, id: "00000000-0000-4000-8000-000000000122", reference: "SUP-2026-0003", category: "MERCHANT", subject: "Merchant cannot update opening hours", priority: "LOW" },
    { ...supportCase, id: "00000000-0000-4000-8000-000000000123", reference: "SUP-2026-0004", category: "FOOD_SAFETY", subject: "Packaging condition reported", priority: "HIGH" },
    ...[
        ["SUP-2026-0005", "Reservation pickup time clarification", "RESERVATION", "MEDIUM", "OPEN"],
        ["SUP-2026-0006", "Incorrect basket contents reported", "OFFER_QUALITY", "MEDIUM", "OPEN"],
        ["SUP-2026-0007", "Shop cannot update opening hours", "MERCHANT_ACCOUNT", "LOW", "OPEN"],
        ["SUP-2026-0008", "Possible cold-chain concern", "FOOD_SAFETY", "HIGH", "ESCALATED"],
    ].map(([reference, subject, category, priority, status], index) => ({
        ...supportCase,
        id: `00000000-0000-4000-8000-${String(130 + index).padStart(12, "0")}`,
        reference, subject, category, priority, status,
        description: `Case details for ${subject.toLowerCase()}.`,
        createdAt: new Date(now.getTime() - (index + 1) * 3600000).toISOString(),
        updatedAt: new Date(now.getTime() - index * 1800000).toISOString(),
    })),
];
const auditRows = Array.from({ length: 14 }, (_, index) => ({
    id: `00000000-0000-4000-8000-${String(500 + index).padStart(12, "0")}`,
    actorUserId: actorId,
    actorName: index % 3 === 0 ? "Nadia El Amrani" : index % 3 === 1 ? "Youssef Bennani" : "Support Agent",
    action: index === 8 ? "SUPPORT_CUSTOMER_DETAILS_REVEALED_AFTER_FOOD_SAFETY_ESCALATION_AND_PRIVACY_REVIEW" : ["MERCHANT_APPROVED", "OFFER_SUSPENDED", "SUPPORT_CASE_RESOLVED", "SUPPORT_CUSTOMER_DETAILS_REVEALED", "AUDIT_LOG_EXPORTED"][index % 5],
    targetType: ["MERCHANT", "OFFER", "SUPPORT_CASE", "CUSTOMER", "AUDIT_EXPORT"][index % 5],
    targetId: index === 8 ? `support-case:${supportCase.reference}:customer:${customerId}:authorized-disclosure-review:food-safety-escalation` : [merchant.id, offer.id, supportCase.reference, customerId, "audit-export-2026-11-23"][index % 5],
    reason: index === 8 ? "The customer disclosure was approved for a documented food-safety escalation after the assigned support agent verified the incident, confirmed the merchant response, checked the reservation history, recorded the operational purpose, and restricted disclosed contact details to the case team. This extended reason deliberately exercises wrapping in the audit ledger and selected-record panel." : index === 0 ? "Business registration, address and owner identity were checked against the submitted application." : index === 1 ? "Offer temporarily hidden while allergen declarations are verified with the merchant." : index === 2 ? "Customer received a resolution after the pickup and food-safety details were reviewed." : index === 3 ? "Authorized support disclosure for a food-safety investigation; customer details were accessed only for this case." : "Operational review completed and action recorded.",
    result: index === 4 ? "DENIED" : index === 7 ? "FAILED" : "SUCCESS",
    correlationId: index === 8 ? "kulha-admin-smoke-correlation-food-safety-disclosure-review-2026-11-23-0009" : `kulha-admin-smoke-${index + 1}`,
    createdAt: new Date(now.getTime() - index * 17 * 60000).toISOString(),
}));
let timeline = [{
    id: "00000000-0000-4000-8000-000000000104", authorType: "CUSTOMER",
    authorUserId: customerId, authorLabel: "Customer", visibility: "CUSTOMER",
    message: "Can you confirm the allergens?", createdAt: now.toISOString(),
}];

function json(response, value, status = 200) {
    response.writeHead(status, { "content-type": "application/json; charset=utf-8" });
    response.end(JSON.stringify(value));
}
function page(items, url) { const currentPage = Math.max(0, Number(url?.searchParams.get("page") ?? 0)); const size = Math.max(1, Number(url?.searchParams.get("size") ?? 20)); return { items: items.slice(currentPage * size, (currentPage + 1) * size), page: currentPage, size, total: items.length }; }
async function waitForBackendRequest(predicate, description) {
    for (let attempt = 0; attempt < 50; attempt += 1) {
        const match = requests.find(predicate);
        if (match) return match;
        await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw new Error(`${description} did not reach the backend. Recent requests: ${JSON.stringify(requests.slice(-24))}`);
}
async function bodyOf(request) {
    let raw = "";
    for await (const chunk of request) raw += chunk;
    return raw ? JSON.parse(raw) : {};
}
function csv(response, filename) {
    response.writeHead(200, {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="${filename}"`,
    });
    response.end("reference,amount\nKULHA-SMOKE-001,40.00\n");
}

const backend = createServer(async (request, response) => {
    const url = new URL(request.url ?? "/", `http://127.0.0.1:${apiPort}`);
    const path = url.pathname.replace(/^\/api\/v1/, "");
    const method = request.method ?? "GET";
    const token = request.headers.authorization ?? "";
    let role = token.includes("support-token") ? "SUPPORT"
        : token.includes("admin-token") ? "ADMIN"
            : token.includes("customer-token") ? "CUSTOMER" : "MERCHANT_OWNER";
    if (role === "CUSTOMER" && merchantApplication?.status === "APPROVED") role = "MERCHANT_OWNER";
    requests.push({ method, path, query: url.search, token });

    if (path === "/auth/login" && method === "POST") {
        const payload = await bodyOf(request);
        const accessToken = String(payload.email ?? "").split("@")[0];
        return json(response, { accessToken, refreshToken: `refresh-${accessToken}`, expiresIn: 3600 });
    }
    if (path === "/me/preferences" && method === "GET") return json(response, { preferredCity: "Casablanca", preferredDistrict: null, locale: url.searchParams.get("locale") ?? "fr" });
    if (path === "/me/notification-preferences" && method === "GET") return json(response, { reservationConfirmations: true, pickupReminders: true, cancellationsAndStatusChanges: true, nearbyBaskets: false, reminderMinutesBefore: 60, emailEnabled: true, smsEnabled: false });
    if (path === "/me") {
        return json(response, {
            id: actorId, email: "browser-smoke@kulha.test", fullName: "KULHA Browser Smoke",
            phone: null, emailVerified: true, roles: [role],
        });
    }
    if (path === "/merchants/me/events" && method === "GET") {
        response.writeHead(200, {
            "content-type": "text/event-stream; charset=utf-8",
            "cache-control": "no-cache, no-transform",
            connection: "keep-alive",
        });
        response.write("event: merchant-status\ndata: " + JSON.stringify({ status: merchantApplication?.status ?? "PENDING" }) + "\n\n");
        merchantEventSubscribers.add(response);
        response.on("close", () => merchantEventSubscribers.delete(response));
        return;
    }
    if (path === "/merchants/me" && method === "GET") {
        if (!merchantApplication) return json(response, { title: "Not found", status: 404 }, 404);
        return json(response, merchantApplication);
    }
    if (path === "/merchants/apply" && method === "POST") {
        const payload = await bodyOf(request);
        merchantApplication = {
            id: "00000000-0000-4000-8000-000000000109",
            ownerUserId: customerId,
            ownerEmail: "browser-smoke@kulha.test",
            ...payload,
            status: "PENDING",
            decisionReason: null,
            createdAt: new Date().toISOString(),
        };
        merchantRows.unshift(merchantApplication);
        return json(response, merchantApplication, 201);
    }
    if (path === "/merchants/me/document-requests" && method === "GET") return json(response, ownDocumentRequests);
    if (path === "/merchants/me/document-requests" && method === "POST") {
        const payload = await bodyOf(request);
        const existing = ownDocumentRequests.find(item => item.documentType === "CNIE" && ["REQUESTED", "SUBMITTED", "VERIFIED", "REUPLOAD_REQUIRED"].includes(item.status));
        if (existing) return json(response, existing);
        const item = { id: "00000000-0000-4000-8000-000000000151", documentType: "CNIE", description: payload.description, status: "REQUESTED", dueAt: null, createdAt: new Date().toISOString() };
        ownDocumentRequests.push(item);
        return json(response, item, 201);
    }
    const ownDocumentUpload = path.match(/^\/merchants\/me\/document-requests\/([^/]+)\/documents$/);
    if (ownDocumentUpload && method === "POST") {
        for await (const chunk of request) void chunk;
        const item = ownDocumentRequests.find(value => value.id === ownDocumentUpload[1]);
        if (item) item.status = "SUBMITTED";
        return json(response, { id: "00000000-0000-4000-8000-000000000152", status: "UPLOADED" }, 201);
    }
    if (path === "/merchants/me" && method === "PUT") {
        const payload = await bodyOf(request);
        if (!merchantApplication) return json(response, { title: "Not found", status: 404 }, 404);
        Object.assign(merchantApplication, payload, { status: "PENDING", decisionReason: null });
        return json(response, merchantApplication);
    }
    if (path === "/offers" && method === "GET") return json(response, page([{ id: offer.id, title: offer.title, category: "BREAD_PASTRY", priceMinor: 4000, originalPriceMinor: 8000, quantityTotal: 10, availableUnits: 8, pickupStart, pickupEnd, merchant: { name: "Boulangerie Test", address: "12 Avenue Hassan II", city: "Casablanca", district: null, pickupInstructions: null } }]));
    if (path === "/merchants/me/workspace") {
        return json(response, {
            shopName: "Boulangerie Test", city: "Casablanca", liveOffers: 2,
            reservedToday: 3, basketsToday: 4, toCollectNow: 1, collectedToday: 2,
            todayOrders: [], offers: [],
        });
    }
    if (path === "/merchants/me/orders") {
        return json(response, [{
            reference: "KULHA-SMOKE-001", customerName: "Client Test", basket: "Panier du fournil",
            quantity: 1, pickupStart, pickupEnd, amountMinor: 4000, status: "CONFIRMED",
            createdAt: now.toISOString(),
        }]);
    }
    if (path === "/merchants/me/staff" && method === "GET") return json(response, staff);
    if (path === "/merchants/me/staff" && method === "POST") {
        const payload = await bodyOf(request);
        staff = [{
            userId: "00000000-0000-4000-8000-000000000105", fullName: "Staff Test",
            email: payload.email, role: "STAFF", canValidatePickups: payload.canValidatePickups,
            canViewOrders: payload.canViewOrders, canManageOffers: payload.canManageOffers,
        }];
        return json(response, staff[0], 201);
    }
    if (path.startsWith("/merchants/me/staff/") && method === "PUT") {
        const payload = await bodyOf(request);
        staff = staff.map(member => member.userId === path.split("/").at(-1) ? { ...member, ...payload } : member);
        return json(response, {});
    }
    if (path === "/merchants/me/sales") {
        return json(response, {
            basketsCollected: 4, salesMinor: 16000, cancelled: 1, notCollected: 0,
            daily: [{ date: now.toISOString().slice(0, 10), amountMinor: 16000 }],
            latestOrders: [],
        });
    }
    if (path === "/merchants/me/sales/export") return csv(response, "kulha-sales.csv");

    if (path === "/admin/merchants" && method === "GET") {
        const rows = merchantRows.filter(item => item.status === url.searchParams.get("status"));
        return json(response, page(rows, url));
    }
    const merchantDocuments = path.match(/^\/admin\/merchants\/([^/]+)\/documents$/);
    if (merchantDocuments && method === "GET") return json(response, [{
        id: "00000000-0000-4000-8000-000000000152",
        requestId: "00000000-0000-4000-8000-000000000151",
        originalFilename: "identity-card.pdf",
        contentType: "application/pdf",
        sizeBytes: 25600,
        status: "UPLOADED",
        ocrStatus: "SUCCEEDED",
        ocrPayload: { text: "KULHA browser smoke document" },
        createdAt: "2026-11-28T10:00:00Z"
    }]);
    if (path.match(/^\/admin\/merchants\/([^/]+)\/document-requests$/) && method === "GET") return json(response, adminDocumentRequests);
    if (path.match(/^\/admin\/merchants\/([^/]+)\/document-requests$/) && method === "POST") {
        const payload = await bodyOf(request);
        const existing = adminDocumentRequests.find(item => item.documentType === payload.documentType && ["REQUESTED", "SUBMITTED", "VERIFIED", "REUPLOAD_REQUIRED"].includes(item.status));
        if (existing) return json(response, existing);
        const item = { id: "00000000-0000-4000-8000-" + String(adminDocumentRequests.length + 151).padStart(12, "0"), documentType: payload.documentType, description: payload.description, status: "REQUESTED", dueAt: null, createdAt: new Date().toISOString() };
        adminDocumentRequests.push(item);
        return json(response, item, 201);
    }
    if (path.match(/^\/admin\/documents\/[^/]+\/review$/) && method === "POST") {
        await bodyOf(request);
        return json(response, {});
    }
    const selectedMerchant = merchantRows.find(item => path === `/admin/merchants/${item.id}`);
    if (selectedMerchant && method === "GET") return json(response, selectedMerchant);
    const merchantDecision = path.match(/^\/admin\/merchants\/([^/]+)\/(approve|request-information|reject)$/);
    if (merchantDecision && method === "POST") {
        const payload = await bodyOf(request);
        const target = merchantRows.find(item => item.id === merchantDecision[1]);
        if (!target) return json(response, { title: "Not found", status: 404 }, 404);
        target.status = merchantDecision[2] === "approve" ? "APPROVED" : merchantDecision[2] === "request-information" ? "INFO_REQUIRED" : "REJECTED";
        target.decisionReason = payload.reason ?? null;
        if (target.id === merchant.id) merchantStatus = target.status;
        if (target.status === "APPROVED") {
            const message = "event: merchant-status\ndata: " + JSON.stringify({ status: "APPROVED" }) + "\n\n";
            for (const subscriber of merchantEventSubscribers) subscriber.write(message);
        }
        return json(response, {});
    }
    if (path === "/admin/offers" && method === "GET") {
        return json(response, page(moderationOffers.map(item => ({ ...item, status: offerStatus })), url));
    }
    if (path === `/admin/offers/${offer.id}/suspend` && method === "POST") {
        await bodyOf(request);
        offerStatus = "SUSPENDED";
        return json(response, {});
    }
    if (path === "/admin/support-cases" && method === "GET") {
        const rows = url.searchParams.get("status") === caseStatus ? supportCases : [];
        return json(response, page(rows, url));
    }
    const selectedCase = supportCases.find(item => path === `/admin/support-cases/${item.reference}`);
    if (selectedCase && method === "GET") return json(response, { summary: selectedCase, timeline });
    if (path === `/admin/support-cases/${supportCase.reference}/messages` && method === "POST") {
        const payload = await bodyOf(request);
        timeline.push({
            id: `00000000-0000-4000-8000-${String(200 + timeline.length).padStart(12, "0")}`,
            authorType: "AGENT", authorUserId: actorId, authorLabel: "Support Agent",
            visibility: payload.sendToCustomer ? "CUSTOMER" : "INTERNAL",
            message: payload.message, createdAt: new Date().toISOString(),
        });
        return json(response, {});
    }
    if (path === `/admin/support-cases/${supportCase.reference}/reveal-customer` && method === "POST") {
        await bodyOf(request);
        return json(response, { fullName: "Customer Example", email: "customer@kulha.test", phone: "+212611111111" });
    }
    if (path === `/admin/support-cases/${supportCase.reference}/actions` && method === "POST") {
        const payload = await bodyOf(request);
        if (payload.action === "RESOLVE") caseStatus = "RESOLVED";
        supportCase.status = caseStatus;
        return json(response, {});
    }
    if (path === "/admin/audit-log" && method === "GET") return json(response, page(auditRows, url));
    if (path === "/admin/audit-log/export") return csv(response, "kulha-audit-log.csv");

    if (path === "/reservations" && method === "GET") return json(response, page([]));
    if (path === "/reservations/pickup/check" && method === "POST") {
        await bodyOf(request);
        return json(response, {
            reference: "KULHA-SMOKE-001", merchantName: "Boulangerie Test",
            offerTitle: "Panier du fournil", quantity: 1, totalPriceMinor: 4000,
            currency: "MAD", pickupStart, pickupEnd, status: "CONFIRMED",
            validationState: "VALID", canConfirm: true,
        });
    }
    if (path === "/reservations/collect" && method === "POST") {
        await bodyOf(request);
        return json(response, {
            reference: "KULHA-SMOKE-001", offerTitle: "Panier du fournil", status: "COMPLETED",
        });
    }
    if (method !== "GET") await bodyOf(request);
    return json(response, {});
});

const isWindows = process.platform === "win32";

// Bind the mock API before starting Next.js. Port 0 lets Windows choose an
// available ephemeral port, avoiding ports reserved by Hyper-V/WSL/WinNAT.
await new Promise((resolve, reject) => {
    const onError = error => {
        backend.off("listening", onListening);
        reject(new Error(`Could not bind the smoke mock API${requestedApiPort ? ` to port ${requestedApiPort}` : " to an available port"}: ${error.message}`));
    };
    const onListening = () => {
        backend.off("error", onError);
        const address = backend.address();
        if (!address || typeof address === "string") {
            reject(new Error("The smoke mock API started without a TCP address."));
            return;
        }
        apiPort = address.port;
        resolve();
    };
    backend.once("error", onError);
    backend.once("listening", onListening);
    backend.listen(requestedApiPort, "127.0.0.1");
});
process.stdout.write(`Smoke mock API listening on 127.0.0.1:${apiPort}\n`);
process.stdout.write(`Smoke app will listen on 0.0.0.0:${port}\n`);

const appEnv = { ...process.env, API_BASE_URL: `http://127.0.0.1:${apiPort}`, APP_ORIGIN: origin, NODE_ENV: "production" };

// `next start` serves a production build and exits immediately if `.next` has none.
// Build first so the smoke test always exercises the current source, using the same
// API_BASE_URL/APP_ORIGIN as the server in case next.config.ts reads them at build time.
// The build runs asynchronously (not spawnSync) so the mock API above stays responsive
// if any page fetches from it during the build.
// Set SMOKE_SKIP_BUILD=1 to reuse an existing `.next` build. Only do that together with a
// fixed SMOKE_API_PORT, because the default API port changes on every run.
async function buildApp() {
    if (process.env.SMOKE_SKIP_BUILD === "1") {
        process.stdout.write("[SMOKE] SMOKE_SKIP_BUILD=1, reusing the existing .next build.\n");
        return;
    }
    process.stdout.write("[SMOKE] Building the Next.js app (next build)...\n");
    const build = spawn(isWindows ? "pnpm.cmd" : "pnpm", ["exec", "next", "build"], {
        env: appEnv,
        stdio: "inherit",
        ...(isWindows ? { shell: true } : {}),
    });
    const code = await new Promise((resolve, reject) => {
        build.once("error", reject);
        build.once("exit", (exitCode, signal) => resolve(exitCode ?? (signal ? 1 : 0)));
    });
    if (code !== 0) throw new Error(`next build failed with exit code ${code}. Fix the build errors above and re-run the smoke test.`);
    process.stdout.write("[SMOKE] Build finished.\n");
}
try {
    await buildApp();
} catch (error) {
    backend.close();
    throw error;
}

const app = spawn(isWindows ? "pnpm.cmd" : "pnpm", ["exec", "next", "start", "--hostname", "0.0.0.0", "--port", String(port)], {
    env: appEnv,
    stdio: "inherit",
    ...(isWindows ? { shell: true } : {}),
});

function stopApp() {
    if (!app.pid || app.exitCode !== null) return;
    if (isWindows) spawnSync("taskkill", ["/pid", String(app.pid), "/t", "/f"], { stdio: "ignore" });
    else app.kill("SIGTERM");
}
process.on("exit", stopApp);
process.on("SIGINT", () => process.exit(130));

async function waitFor(url, child) {
    for (let attempt = 0; attempt < 60; attempt += 1) {
        if (child.exitCode !== null) throw new Error(`Next.js exited early with code ${child.exitCode}`);
        try {
            const response = await fetch(url);
            if (response.status < 500) return;
        } catch { /* server is still starting */ }
        await new Promise(resolve => setTimeout(resolve, 1000));
    }
    throw new Error(`Timed out waiting for ${url}`);
}
async function loginContext(browser, token, viewport = { width: 390, height: 844 }) {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    await page.goto(origin + "/en/login", { waitUntil: "domcontentloaded" });
    const status = await page.evaluate(async accessToken => {
        const response = await fetch("/api/auth/login", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ email: accessToken + "@kulha.test", password: "browser-smoke" }),
        });
        return response.status;
    }, token);
    if (status !== 200) throw new Error(`Browser smoke login failed with HTTP ${status} for ${token}.`);
    const cookies = await context.cookies(origin);
    if (!cookies.some(cookie => cookie.name === "kulha_at" && cookie.value === token)) {
        throw new Error("Login endpoint did not issue the HttpOnly KULHA access cookie.");
    }
    await page.close();
    return context;
}
async function assertNoHorizontalOverflow(page, route, width) {
    const dimensions = await page.evaluate(() => ({
        viewport: window.innerWidth, document: document.documentElement.scrollWidth, body: document.body.scrollWidth,
    }));
    if (dimensions.document > dimensions.viewport + 1 || dimensions.body > dimensions.viewport + 1) {
        throw new Error(`Horizontal overflow at ${width}px on ${route}: ${JSON.stringify(dimensions)}`);
    }
}
async function assertCompactWorkspaceFits(page, route, width, height) {
    const metrics = await page.evaluate(() => {
        const owners = [...document.querySelectorAll("*")].filter(element => {
            const style = getComputedStyle(element);
            return ["auto", "scroll"].includes(style.overflowY) && element.scrollHeight > element.clientHeight + 2;
        }).slice(0, 8).map(element => ({
            tag: element.tagName.toLowerCase(),
            className: typeof element.className === "string" ? element.className.slice(0, 100) : "",
            clientHeight: element.clientHeight,
            scrollHeight: element.scrollHeight,
        }));
        return {
            viewportHeight: window.innerHeight,
            documentHeight: document.documentElement.scrollHeight,
            bodyHeight: document.body.scrollHeight,
            verticalScrollOwners: owners,
            layoutNodes: [".kulhaAdminShell", ".kulhaAdminShell > main", ".kulhaAdminShell > main > *", "#contenu", "#contenu > *", "body > footer"].map(selector => {
                const element = document.querySelector(selector);
                if (!element) return { selector, missing: true };
                const rect = element.getBoundingClientRect();
                const style = getComputedStyle(element);
                return { selector, top: Math.round(rect.top), bottom: Math.round(rect.bottom), height: Math.round(rect.height), clientHeight: element.clientHeight, scrollHeight: element.scrollHeight, overflowY: style.overflowY, gridTemplateColumns: style.gridTemplateColumns };
            }),
            bodyChildren: [...document.body.children].map(element => ({ tag: element.tagName.toLowerCase(), id: element.id, className: typeof element.className === "string" ? element.className.slice(0, 160) : "", height: Math.round(element.getBoundingClientRect().height), top: Math.round(element.getBoundingClientRect().top), bottom: Math.round(element.getBoundingClientRect().bottom), display: getComputedStyle(element).display, position: getComputedStyle(element).position })),
            overflowElements: [...document.querySelectorAll("*")].map(element => {
                const rect = element.getBoundingClientRect();
                const style = getComputedStyle(element);
                return { tag: element.tagName.toLowerCase(), className: typeof element.className === "string" ? element.className.slice(0, 100) : "", top: Math.round(rect.top), bottom: Math.round(rect.bottom), height: Math.round(rect.height), position: style.position, overflowY: style.overflowY };
            }).filter(item => item.bottom > window.innerHeight + 2 && item.height > 0 && item.position !== "fixed").sort((a,b) => b.bottom-a.bottom).slice(0, 12),
        };
    });
    if (metrics.documentHeight > height + 2 || metrics.bodyHeight > height + 2) {
        throw new Error(`Unnecessary page scrolling at ${width}x${height} on ${route}: ${JSON.stringify(metrics)}`);
    }
}
async function assertAdminLoginLayout(page, width, height) {
    const metrics = await page.evaluate(() => {
        const root = document.querySelector("main.admin-login-shell");
        if (!root) return { missingRoot: true };
        const accessPanel = root.querySelector('[data-testid="admin-login-access-panel"]');
        const form = root.querySelector("form.auth-form-fields");
        const fields = [...(form?.querySelectorAll("input, button[type=submit]") ?? [])];
        const rect = element => {
            if (!element) return null;
            const value = element.getBoundingClientRect();
            return { top: value.top, bottom: value.bottom, left: value.left, right: value.right, height: value.height };
        };
        return {
            missingRoot: false,
            documentWidth: document.documentElement.scrollWidth,
            bodyWidth: document.body.scrollWidth,
            documentHeight: document.documentElement.scrollHeight,
            bodyHeight: document.body.scrollHeight,
            root: rect(root),
            accessPanel: rect(accessPanel),
            accessClientHeight: accessPanel?.clientHeight ?? 0,
            accessScrollHeight: accessPanel?.scrollHeight ?? 0,
            fields: fields.map(element => {
                const value = element.getBoundingClientRect();
                return {
                    type: element.getAttribute("type"),
                    top: value.top, bottom: value.bottom, left: value.left, right: value.right,
                    visible: !!(element.offsetWidth || element.offsetHeight)
                };
            })
        };
    });
    if (metrics.missingRoot || !metrics.accessPanel || metrics.documentWidth > width + 1 || metrics.bodyWidth > width + 1) {
        throw new Error("Admin login horizontal overflow or missing layout at " + width + "x" + height + ": " + JSON.stringify(metrics));
    }
    if (metrics.fields.length < 3 || metrics.fields.some(field => !field.visible || field.left < -1
        || field.right > width + 1 || field.top < -1 || field.bottom > height + 1)) {
        throw new Error("Admin login form controls are missing or clipped at " + width + "x" + height + ": " + JSON.stringify(metrics));
    }
    if (width >= 761 && (metrics.documentHeight > height + 1 || metrics.bodyHeight > height + 1
        || metrics.root.top < -1 || metrics.root.bottom > height + 1
        || metrics.accessPanel.top < -1 || metrics.accessPanel.bottom > height + 1
        || metrics.accessScrollHeight > metrics.accessClientHeight + 2)) {
        throw new Error("Admin login must fit without page or inner-panel scrolling at " + width + "x" + height + ": " + JSON.stringify(metrics));
    }
}
async function assertOfferModerationLayout(page, width, height) {
    const metrics = await page.evaluate(() => {
        const workspace = document.querySelector('[data-testid="offer-workspace"]');
        const picker = document.querySelector('[data-testid="offer-picker"]');
        const preview = document.querySelector('[data-testid="offer-detail-panel"]');
        const tabs = [...document.querySelectorAll('[role="tablist"] button')];
        const box = element => {
            if (!element) return null;
            const rect = element.getBoundingClientRect();
            return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, height: rect.height };
        };
        return {
            documentWidth: document.documentElement.scrollWidth,
            bodyWidth: document.body.scrollWidth,
            workspace: box(workspace), picker: box(picker), preview: box(preview),
            direction: workspace ? getComputedStyle(workspace).direction : "missing",
            tabHeights: tabs.map(tab => Math.round(tab.getBoundingClientRect().height)),
            offerCount: document.querySelectorAll('[data-testid="offer-queue"] > *').length,
            longTitleCount: [...document.querySelectorAll('[data-testid="offer-queue"] strong')].filter(element => (element.textContent ?? "").trim().length > 48).length,
            columns: workspace ? getComputedStyle(workspace).gridTemplateColumns : "",
        };
    });
    if (metrics.documentWidth > width + 1 || metrics.bodyWidth > width + 1)
        throw new Error(`Offer moderation horizontal overflow at ${width}x${height}: ${JSON.stringify(metrics)}`);
    if (!metrics.workspace || !metrics.picker || !metrics.preview)
        throw new Error(`Offer moderation layout regions are missing at ${width}x${height}: ${JSON.stringify(metrics)}`);
    if (metrics.tabHeights.some(value => value > 44))
        throw new Error(`Admin status filters must remain compact at ${width}x${height}: ${JSON.stringify(metrics.tabHeights)}`);
    if (width >= 900) {
        const wrongSide = metrics.direction === "rtl"
            ? metrics.picker.left <= metrics.preview.left
            : metrics.picker.left >= metrics.preview.left;
        if (wrongSide) throw new Error(`Offer queue must remain beside its detail panel in ${metrics.direction} layout at ${width}px: ${JSON.stringify(metrics)}`);
    }
    if (width < 900 && metrics.picker.bottom > metrics.preview.top + 2)
        throw new Error(`Mobile offer panels must stack naturally at ${width}px: ${JSON.stringify(metrics)}`);
    if (metrics.offerCount < 5 || metrics.longTitleCount < 1)
        throw new Error(`Offer moderation fixtures must exercise a populated queue and a long offer title: ${JSON.stringify(metrics)}`);
}


async function assertAdminStatusControls(page, route, width, height) {
    const controls = await page.evaluate(() => [...document.querySelectorAll('[role="tablist"] button')].map(button => {
        const rect = button.getBoundingClientRect();
        const style = getComputedStyle(button);
        return { height: rect.height, radius: parseFloat(style.borderTopLeftRadius) };
    }));
    if (controls.some(control => control.height > 44 || control.radius > 16)) {
        throw new Error("Admin status controls are oversized at " + width + "x" + height + " on " + route + ": " + JSON.stringify(controls));
    }
}

async function openMerchantVerifyMode(page) {
    const panel = page.getByTestId("merchant-review-detail-panel");
    await panel.waitFor({ state: "visible" });
    const workflow = page.getByTestId("merchant-review-workflow");
    await workflow.waitFor({ state: "visible" });
    await panel.getByTestId("merchant-document-review").waitFor({ state: "visible" });
    return workflow;
}
async function setOfferViewMode(page, mode) {
    const panel = page.getByTestId("offer-detail-panel");
    await panel.waitFor({ state: "visible" });
    const writing = (await page.getByTestId("offer-write-pane").count()) > 0;
    if ((mode === "write") !== writing) await panel.locator("header button").first().click();
    await page.getByTestId(mode === "write" ? "offer-write-pane" : "offer-preview-scroll").waitFor({ state: "visible" });
}

async function assertMerchantReviewLayout(page, width, height) {
    await openMerchantVerifyMode(page);
    // Decision fields (reason + internal note) only render once a decision is chosen.
    await page.getByTestId("merchant-review-decision").getByRole("button").nth(1).click();
    await page.getByTestId("merchant-review-decision").locator("textarea").first().waitFor({ state: "visible" });
    const metrics = await page.evaluate(() => {
        const detail = document.querySelector('[data-testid="merchant-review-detail-panel"]');
        const heading = document.querySelector('[data-testid="admin-page-heading"]');
        const topbar = document.querySelector('[data-testid="admin-console-topbar"]');
        const tabs = document.querySelector('.kulhaAdminShell[data-page="merchant-review"] [role="tablist"]');
        const workflow = document.querySelector('[data-testid="merchant-review-workflow"]');
        const decision = document.querySelector('[data-testid="merchant-review-decision"]');
        const footer = document.querySelector('[data-testid="merchant-review-footer"]');
        const box = element => {
            if (!element) return null;
            const rect = element.getBoundingClientRect();
            return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, height: rect.height };
        };
        const buttons = [...(decision?.querySelectorAll('button') ?? [])].map(button => {
            const rect = button.getBoundingClientRect();
            return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right };
        });
        const textareas = [...(decision?.querySelectorAll('textarea') ?? [])].map(element => {
            const rect = element.getBoundingClientRect();
            return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, visible: rect.width > 0 && rect.height > 0 };
        });
        const footerButton = footer?.querySelector('button');
        const footerText = footer?.querySelector('p');
        const actionRect = footerButton?.getBoundingClientRect();
        const noteRect = footerText?.getBoundingClientRect();
        return {
            detail: box(detail), heading: box(heading), topbar: box(topbar), tabs: box(tabs),
            workflow: box(workflow), decision: box(decision), footer: box(footer),
            documentWidth: document.documentElement.scrollWidth, scrollY: window.scrollY,
            buttons, textareas,
            footerAction: actionRect ? { top: actionRect.top, bottom: actionRect.bottom, left: actionRect.left, right: actionRect.right } : null,
            footerNote: noteRect ? { top: noteRect.top, bottom: noteRect.bottom, left: noteRect.left, right: noteRect.right } : null,
            selectedMerchant: detail?.textContent?.includes('Boulangerie Test') ?? false
        };
    });
    if (!metrics.detail || !metrics.heading || !metrics.topbar || !metrics.tabs
        || !metrics.workflow || !metrics.decision || !metrics.footer
        || !metrics.footerAction || !metrics.footerNote || !metrics.selectedMerchant) {
        throw new Error("Merchant review decision workspace is incomplete at " + width + "x" + height + ": " + JSON.stringify(metrics));
    }
    if (metrics.documentWidth > width + 1 || metrics.detail.left < -1 || metrics.detail.right > width + 1) {
        throw new Error("Merchant review horizontal clipping at " + width + "x" + height + ": " + JSON.stringify(metrics));
    }
    if (metrics.scrollY > 1 || metrics.heading.top < metrics.topbar.bottom - 1
        || metrics.tabs.top < metrics.heading.top - 1 || metrics.tabs.bottom > metrics.heading.bottom + 1) {
        throw new Error("Merchant review heading, filters and topbar overlap or start scrolled at " + width + "x" + height + ": " + JSON.stringify(metrics));
    }
    if (metrics.buttons.length !== 3 || metrics.textareas.length !== 2 || metrics.textareas.some(field => !field.visible)) {
        throw new Error("Merchant review decision controls are missing at " + width + "x" + height + ": " + JSON.stringify(metrics));
    }
    const overlaps = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
    for (let i = 0; i < metrics.buttons.length; i++) for (let j = i + 1; j < metrics.buttons.length; j++) {
        if (overlaps(metrics.buttons[i], metrics.buttons[j])) {
            throw new Error("Merchant review decision buttons overlap at " + width + "x" + height + ": " + JSON.stringify(metrics));
        }
    }
    if (overlaps(metrics.footerAction, metrics.footerNote)) {
        throw new Error("Merchant review decision note overlaps the final action at " + width + "x" + height + ": " + JSON.stringify(metrics));
    }
    if (width >= 900 && metrics.footer.bottom > height + 2) {
        throw new Error("Merchant review final action is below the desktop viewport at " + width + "x" + height + ": " + JSON.stringify(metrics));
    }
}


async function assertOfferDecisionAccessible(page, width, height) {
    const failures = [];
    const check = (ok, message) => { if (!ok) failures.push(message); };
    const fmt = value => Number.isFinite(value) ? value.toFixed(1) : String(value);

    // ---- Read mode: offer facts, food safety and evidence scroll independently.
    await setOfferViewMode(page, "read");
    const read = await page.evaluate(() => {
        const q = id => document.querySelector(`[data-testid="${id}"]`);
        const box = element => {
            if (!element) return null;
            const rect = element.getBoundingClientRect();
            return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, height: rect.height };
        };
        const picker = q("offer-picker"), queue = q("offer-queue"), pagination = q("offer-pagination");
        const preview = q("offer-detail-panel"), scroll = q("offer-preview-scroll");
        const evidence = q("offer-evidence"), alert = q("offer-food-safety-alert");
        return {
            picker: box(picker), queue: box(queue), pagination: box(pagination),
            preview: box(preview), scroll: box(scroll), evidence: box(evidence), title: box(preview?.querySelector("h2")),
            queueClient: queue?.clientHeight ?? 0, queueScroll: queue?.scrollHeight ?? 0,
            queueOverflow: queue ? getComputedStyle(queue).overflowY : "missing",
            previewClient: preview?.clientHeight ?? 0,
            previewOverflow: preview ? getComputedStyle(preview).overflowY : "missing",
            scrollOverflow: scroll ? getComputedStyle(scroll).overflowY : "missing",
            documentWidth: document.documentElement.scrollWidth,
            evidenceInScroll: Boolean(scroll && evidence && scroll.contains(evidence)),
            alertInScroll: Boolean(scroll && alert && scroll.contains(alert)),
        };
    });
    check(Boolean(read.picker && read.queue && read.pagination && read.preview), "offer picker, queue, pagination or preview is missing");
    check(Boolean(read.scroll), "independent preview scroll region is missing");
    check(Boolean(read.evidence), "evidence section is missing");
    check(read.documentWidth <= width + 1, `document width ${read.documentWidth}px exceeds viewport ${width}px`);
    check(read.pagination && read.picker && read.pagination.top >= read.picker.top - 1 && read.pagination.bottom <= read.picker.bottom + 1,
        "pagination escapes the offer picker");
    check(read.evidenceInScroll, "evidence is not inside the independent preview scroll region");
    check(read.alertInScroll, "food-safety warning is not inside the preview scroll region");
    check(read.scroll && read.preview && read.scroll.top >= read.preview.top - 1 && read.scroll.bottom <= read.preview.bottom + 1,
        "preview scroll region escapes the preview card");
    check(read.title && read.preview && read.title.top >= read.preview.top - 1 && read.title.bottom <= read.preview.bottom + 1,
        "selected offer title escapes the preview card");
    check(read.previewOverflow === "hidden", `preview overflow is ${read.previewOverflow}, expected hidden`);
    check(read.scrollOverflow === "auto", `preview scroll overflow is ${read.scrollOverflow}, expected auto`);
    check(read.previewClient >= 100, `preview client height ${read.previewClient}px is below 100px`);
    if (width >= 1100 && height <= 820) {
        check(read.queueClient >= 40, `queue client height ${read.queueClient}px is below 40px`);
        check(read.queueScroll > read.queueClient + 2, `queue scroll height ${read.queueScroll}px does not exceed client height ${read.queueClient}px`);
        check(read.queueOverflow === "auto", `queue overflow is ${read.queueOverflow}, expected auto`);
    }

    // ---- Write mode: reason + decision controls must be legible and reachable.
    await setOfferViewMode(page, "write");
    const write = await page.evaluate(() => {
        const q = id => document.querySelector(`[data-testid="${id}"]`);
        const font = element => element ? Number.parseFloat(getComputedStyle(element).fontSize) : null;
        const height = element => element ? element.getBoundingClientRect().height : 0;
        const pane = q("offer-write-pane"), reasonPanel = q("offer-decision-reason"), footer = q("offer-moderation-footer");
        const field = reasonPanel?.querySelector("textarea");
        const chips = [...(reasonPanel?.querySelectorAll("button") ?? [])];
        const decisions = [...(pane?.querySelectorAll("button[data-action]") ?? [])];
        const action = footer?.querySelector("button");
        return {
            pane: Boolean(pane), reasonPanel: Boolean(reasonPanel), field: Boolean(field), footer: Boolean(footer), action: Boolean(action),
            fieldHeight: height(field), labelFont: font(reasonPanel?.querySelector("label")), fieldFont: font(field),
            chipFonts: chips.map(font), chipHeights: chips.map(height),
            decisionFonts: decisions.map(font), decisionHeights: decisions.map(height),
            footerFont: font(footer?.querySelector("p")), actionHeight: height(action),
            documentWidth: document.documentElement.scrollWidth,
        };
    });
    check(write.pane && write.reasonPanel && write.field && write.footer && write.action, "write pane, reason panel, footer or primary action is missing");
    check(write.fieldHeight >= 44, `reason textarea height ${fmt(write.fieldHeight)} must be >= 44px`);
    check(write.documentWidth <= width + 1, `document width ${write.documentWidth}px exceeds viewport ${width}px (write mode)`);
    check(write.labelFont >= 11, `reason label font ${fmt(write.labelFont)}px is below 11px`);
    check(write.fieldFont >= 11, `reason textarea font ${fmt(write.fieldFont)}px is below 11px`);
    check(write.chipFonts.length === 4 && write.chipFonts.every(size => size >= 11), `reason chip fonts ${write.chipFonts.map(fmt).join(", ")}px must be 4 values >= 11px`);
    check(write.chipHeights.length === 4 && write.chipHeights.every(size => size >= 30), `reason chip heights ${write.chipHeights.map(fmt).join(", ")}px must be 4 values >= 30px`);
    check(write.decisionFonts.length === 3 && write.decisionFonts.every(size => size >= 11), `decision button fonts ${write.decisionFonts.map(fmt).join(", ")}px must be 3 values >= 11px`);
    check(write.decisionHeights.length === 3 && write.decisionHeights.every(size => size >= 30), `decision button heights ${write.decisionHeights.map(fmt).join(", ")}px must be 3 values >= 30px`);
    check(write.footerFont >= 11, `footer note font ${fmt(write.footerFont)}px is below 11px`);
    check(write.actionHeight >= 36, `primary action height ${fmt(write.actionHeight)}px is below 36px`);
    // The write pane may scroll on short laptops; the primary action must be reachable by scrolling it into view.
    const action = page.getByTestId("offer-moderation-footer").locator("button").first();
    await action.scrollIntoViewIfNeeded();
    const actionBox = await action.boundingBox();
    const previewBox = await page.getByTestId("offer-detail-panel").boundingBox();
    check(actionBox && previewBox && actionBox.y >= previewBox.y - 1 && actionBox.y + actionBox.height <= previewBox.y + previewBox.height + 1,
        `primary action escapes the preview card: ${JSON.stringify({ actionBox, previewBox })}`);
    check(actionBox && actionBox.y + actionBox.height <= height + 2, `primary action is below the ${height}px viewport even after scrolling it into view`);

    if (failures.length) {
        await page.screenshot({ path: `artifacts/browser-screenshots/FAIL-offer-${width}x${height}.png`, animations: "disabled" });
        throw new Error(`Offer decision failed at ${width}x${height}:\n- ${failures.join("\n- ")}`);
    }
    await setOfferViewMode(page, "read");
    process.stdout.write(`PASS offer read + write layout ${width}x${height}\n`);
}
async function assertSupportTimelineVisible(page, width, height) {
    const history = page.getByTestId("support-case-history");
    const timeline = page.getByTestId("support-case-timeline");
    const firstMessage = timeline.locator("article").first();
    await firstMessage.waitFor({ state: "visible" });
    const firstBox = await firstMessage.boundingBox();
    const historyBox = await history.boundingBox();
    const composer = page.getByTestId("support-message-composer");
    const composerBox = await composer.boundingBox();
    if (!firstBox || !historyBox || !composerBox) {
        throw new Error("Support timeline or reply composer is missing at " + width + "x" + height + ".");
    }
    if (width >= 900 && (firstBox.y + firstBox.height <= historyBox.y
        || firstBox.y >= historyBox.y + historyBox.height)) {
        throw new Error("The first support conversation message is not visible in the initial timeline viewport at "
            + width + "x" + height + ": " + JSON.stringify({ firstBox, historyBox }));
    }
    // The context / case-management column must stay inside the detail panel.
    const contextFits = await page.evaluate(() => {
        const detail = document.querySelector('[data-testid="support-case-detail"]');
        const aside = detail?.querySelector("aside");
        if (!detail || !aside) return { missing: true };
        const d = detail.getBoundingClientRect();
        const a = aside.getBoundingClientRect();
        return { missing: false, ok: a.top >= d.top - 1 && a.bottom <= d.bottom + 1 && a.left >= d.left - 1 && a.right <= d.right + 1, d: { top: d.top, bottom: d.bottom }, a: { top: a.top, bottom: a.bottom } };
    });
    if (contextFits.missing || !contextFits.ok) {
        throw new Error("Support context panel is missing or escapes the detail panel at " + width + "x" + height + ": " + JSON.stringify(contextFits));
    }
    await history.evaluate(element => { element.scrollTop = element.scrollHeight; });
    const composerAfterScroll = await composer.boundingBox();
    if (!composerAfterScroll || Math.abs(composerAfterScroll.y - composerBox.y) > 1) {
        throw new Error("Support reply composer moved while the conversation timeline scrolled at " + width + "x" + height + ".");
    }
    await history.evaluate(element => { element.scrollTop = 0; });
}

async function assertAuditExplorerLayout(page, width, height) {
    const metrics = await page.evaluate(() => {
        const explorer = document.querySelector('[data-testid="audit-explorer"]');
        const table = document.querySelector('[data-testid="audit-table-card"]');
        const tableViewport = table?.querySelector(".table");
        const firstRow = table?.querySelector("tbody tr");
        const detail = document.querySelector('[data-testid="audit-record-detail"]');
        const header = document.querySelector('[data-testid="audit-record-header"]');
        const box = element => {
            if (!element) return null;
            const rect = element.getBoundingClientRect();
            return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, width: rect.width, height: rect.height };
        };
        return {
            explorer: box(explorer), table: box(table), detail: box(detail), header: box(header),
            direction: explorer ? getComputedStyle(explorer).direction : "missing",
            scrollWidth: document.documentElement.scrollWidth,
            tableViewportWidth: tableViewport?.clientWidth ?? 0,
            tableViewportScrollWidth: tableViewport?.scrollWidth ?? 0,
            mobileRowDisplay: firstRow ? getComputedStyle(firstRow).display : "missing",
            mobileCells: firstRow?.querySelectorAll("td[data-label]").length ?? 0,
            detailText: detail?.textContent ?? ""
        };
    });
    if (!metrics.explorer || !metrics.table || !metrics.detail || !metrics.header
        || metrics.detail.width < 220 || metrics.detailText.length < 180) {
        throw new Error("Audit ledger and selected-record details are not both rendered at " + width + "x" + height + ": " + JSON.stringify(metrics));
    }
    if (metrics.scrollWidth > width + 1) {
        throw new Error("Audit explorer introduces horizontal page overflow at " + width + "x" + height + ": " + JSON.stringify(metrics));
    }
    if (width >= 900) {
        const separated = metrics.direction === "rtl"
            ? metrics.detail.right <= metrics.table.left + 2
            : metrics.table.right <= metrics.detail.left + 2;
        if (!separated) {
            throw new Error("Audit selected-record panel must sit beside the ledger in " + metrics.direction + " layout at "
                + width + "x" + height + ": " + JSON.stringify(metrics));
        }
    } else {
        if (metrics.detail.top < metrics.table.bottom - 1) {
            throw new Error("Audit selected-record panel must stack below the ledger on mobile at " + width + "px: " + JSON.stringify(metrics));
        }
        if (metrics.tableViewportScrollWidth > metrics.tableViewportWidth + 1
            || metrics.mobileRowDisplay !== "grid" || metrics.mobileCells !== 6) {
            throw new Error("Audit mobile events must use labeled stacked cells without horizontal scrolling at " + width + "x" + height + ": " + JSON.stringify(metrics));
        }
    }
}

let browser;
try {
    await waitFor(origin + "/en/login", app);
    process.stdout.write("[SMOKE] Loading project Playwright...\n");
    const { chromium } = await import("@playwright/test");
    process.stdout.write("[SMOKE] Launching Chromium...\n");
    try {
        browser = await chromium.launch({ headless: true, timeout: 30000 });
    } catch (error) {
        if (String(error.message).includes("Executable doesn't exist")) {
            throw new Error("Playwright's Chromium is not installed. Run: pnpm exec playwright install chromium");
        }
        throw error;
    }
    process.stdout.write("[SMOKE] Chromium launched.\n");
    {
        const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
        const page = await context.newPage();
        const frenchInfoPaths = ["/for-shops", "/about", "/faq", "/how-it-works", "/categories", "/contact", "/pickup-policy"];
        for (const path of frenchInfoPaths) {
            const response = await page.goto(origin + path, { waitUntil: "networkidle" });
            if (response?.status() !== 200) throw new Error("French information page " + path + " returned " + response?.status());
            if (await page.locator("body").innerText().then(text => text.includes("404 · PAGE INTROUVABLE"))) {
                throw new Error("French information page " + path + " rendered the 404 page.");
            }
        }
        const frenchUtilityPaths = ["/privacy", "/terms"];
        for (const path of frenchUtilityPaths) {
            const response = await page.goto(origin + path, { waitUntil: "networkidle" });
            if (response?.status() !== 200) throw new Error("French legal page " + path + " returned " + response?.status());
        }
        await context.close();
        process.stdout.write("PASS French canonical routes: information and legal pages resolve through the locale segment\n");
    }

    {
        const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
        const page = await context.newPage();
        for (const route of [
            { path: "/verify-email", heading: "Vérifiez votre boîte de réception" },
            { path: "/en/verify-email", heading: "Check your inbox" },
            { path: "/ar/verify-email", heading: "تحقق من بريدك الوارد" }
        ]) {
            const response = await page.goto(origin + route.path, { waitUntil: "networkidle" });
            if (response?.status() !== 200) throw new Error("Verification page failed: " + route.path);
            await page.getByRole("heading", { name: route.heading }).waitFor({ state: "visible" });
            if (!(await page.locator('input[name="email"]').isVisible())) {
                throw new Error("Verification page must provide the resend email form: " + route.path);
            }
            if (await page.locator(".auth-benefit-panel").count()) {
                throw new Error("Verification page must not use the split sign-in layout.");
            }
            await page.goto(origin + route.path + "#token=browser-smoke-token&intent=merchant", { waitUntil: "networkidle" });
            if (await page.locator(".rail").count()) throw new Error("Merchant verification must not display the onboarding sidebar.");
            const pageOverflow = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
            if (pageOverflow > 2) throw new Error("Verification page should fit the viewport without unnecessary scrolling: " + route.path + " overflow=" + pageOverflow);
        }
        await context.close();
        process.stdout.write("PASS localized standalone email verification empty state\n");
    }

    {
        const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
        const page = await context.newPage();
        const shopPage = await page.goto(origin + "/for-shops", { waitUntil: "networkidle" });
        if (shopPage?.status() !== 200) throw new Error("The public shop-owner landing page did not load.");
        const registerLink = page.getByRole("link", { name: /Créer mon compte commerçant/ }).first();
        const loginLink = page.getByRole("link", { name: /Déjà un compte commerçant/ }).first();
        if (!(await registerLink.isVisible()) || !(await loginLink.isVisible())) {
            const links = await page.locator("a").evaluateAll(items => items.map(item => ({ text: item.textContent?.trim(), href: item.getAttribute("href"), visible: Boolean(item.getClientRects().length) })));
            throw new Error("The shop-owner page must expose both registration and sign-in actions. Links: " + JSON.stringify(links));
        }
        await registerLink.click();
        await page.waitForURL("**/register/merchant");
        if (!(await page.locator('input[name="fullName"]').isVisible())) {
            throw new Error("The shop-owner registration form did not load.");
        }
        await page.goto(origin + "/for-shops", { waitUntil: "networkidle" });
        const loginHref = await page.getByRole("link", { name: /Déjà un compte commerçant/ }).first().getAttribute("href");
        if (loginHref !== "/merchant/login") {
            throw new Error("The shop-owner sign-in link must use the dedicated merchant login route and return to the application.");
        }
        if (await page.getByRole("heading", { level: 1 }).count() !== 1) {
            throw new Error("The shop-owner landing page must have exactly one main heading.");
        }
        if (await page.locator("ol").filter({ has: page.locator("li") }).count() === 0) {
            throw new Error("The shop-owner page must show its onboarding timeline.");
        }
        for (const width of [360, 768, 1280]) {
            await page.setViewportSize({ width, height: width === 360 ? 780 : 900 });
            await assertNoHorizontalOverflow(page, "/for-shops", width);
        }
        for (const localized of [
            { path: "/en/for-shops", direction: "ltr", register: /Create my shop account/ },
            { path: "/ar/for-shops", direction: "rtl", register: /إنشاء حساب المتجر/ }
        ]) {
            const response = await page.goto(origin + localized.path, { waitUntil: "networkidle" });
            if (response?.status() !== 200) throw new Error("Localized shop-owner page failed: " + localized.path);
            if (await page.locator("main").last().getAttribute("dir") !== localized.direction) {
                throw new Error("Shop-owner page direction is incorrect: " + localized.path);
            }
            if (await page.getByRole("heading", { level: 1 }).count() !== 1 || !(await page.getByRole("link", { name: localized.register }).first().isVisible())) {
                throw new Error("Localized shop-owner page content did not render: " + localized.path);
            }
            await page.setViewportSize({ width: 360, height: 780 });
            await assertNoHorizontalOverflow(page, localized.path, 360);
            await page.setViewportSize({ width: 1280, height: 900 });
        }
        await page.goto(origin + "/for-shops", { waitUntil: "networkidle" });
        await page.getByRole("link", { name: /Déjà un compte commerçant/ }).first().click();
        await page.waitForURL("**/merchant/login");
        if (!(await page.locator('input[name="email"]').isVisible())) {
            throw new Error("The shop-owner sign-in form did not load.");
        }
        if (!(await page.getByText("Connexion commerçant", { exact: true }).isVisible())) {
            throw new Error("The dedicated merchant login heading did not render.");
        }
        if (await page.locator(".auth-mode-switch").count()) {
            throw new Error("Merchant login must not expose the customer login/register switch.");
        }
        for (const localized of [{ path: "/en/merchant/login", heading: "Merchant sign in" }, { path: "/ar/merchant/login", heading: "تسجيل دخول التاجر" }]) {
            const localizedResponse = await page.goto(origin + localized.path, { waitUntil: "networkidle" });
            if (localizedResponse?.status() !== 200 || !(await page.getByText(localized.heading, { exact: true }).isVisible())) {
                throw new Error("Localized merchant login did not render: " + localized.path);
            }
            if (await page.locator(".auth-mode-switch").count()) {
                throw new Error("Localized merchant login must not expose the customer login/register switch.");
            }
        }
        await context.close();
        process.stdout.write("PASS shop-owner entry: public registration and sign-in routes are reachable and sign-in returns to merchant application\n");
    }


    // Public, customer and merchant experiences retain the full responsive matrix.
    const sizes = [
        { width: 1920, height: 1080 }, { width: 1440, height: 900 },
        { width: 1366, height: 768 }, { width: 1280, height: 720 },
        { width: 1279, height: 720 }, { width: 1100, height: 720 },
        { width: 1024, height: 768 }, { width: 768, height: 1024 },
        { width: 390, height: 844 },
    ];
    // Admin is a desktop-only operations workspace: never run /admin pages at tablet or phone widths.
    const adminDesktopSizes = sizes.filter(size => size.width >= 1024);
    mkdirSync("artifacts/browser-screenshots", { recursive: true });

    // Admin login is public: cover the required viewport matrix in English and Arabic.
    {
        for (const locale of [
            { code: "en", heading: "Administrator sign in", direction: "ltr" },
            { code: "ar", heading: "دخول الإدارة", direction: "rtl" }
        ]) {
            const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
            const page = await context.newPage();
            const errors = [];
            page.on("pageerror", error => errors.push(error.message));
            for (const size of adminDesktopSizes) {
                await page.setViewportSize(size);
                const route = "/" + locale.code + "/admin/login";
                await page.goto(origin + route, { waitUntil: "networkidle", timeout: 30000 });
                await page.getByRole("heading", { name: locale.heading }).waitFor({ state: "visible" });
                await page.locator('input[type="email"]').waitFor({ state: "visible" });
                await page.locator('input[type="password"]').waitFor({ state: "visible" });
                const direction = await page.locator("main.admin-login-shell").getAttribute("dir");
                if (direction !== locale.direction) throw new Error(route + " expected dir=" + locale.direction + ", received " + direction + ".");
                await assertNoHorizontalOverflow(page, route, size.width);
                await assertAdminLoginLayout(page, size.width, size.height);
                await page.screenshot({
                    path: join("artifacts/browser-screenshots", locale.code + "-admin-login-" + size.width + "x" + size.height + ".png"),
                    animations: "disabled"
                });
                if (size.width === 1366) {
                    await page.locator('form.auth-form-fields button[type="submit"]').click();
                    await page.waitForFunction(() => document.querySelector('#email[aria-invalid="true"]')
                        && document.querySelector('#password[aria-invalid="true"]'));
                    await page.screenshot({
                        path: join("artifacts/browser-screenshots", locale.code + "-admin-login-1366x768-validation.png"),
                        animations: "disabled"
                    });
                    const password = page.locator("#password");
                    await page.locator(".password-toggle").click();
                    if (await password.getAttribute("type") !== "text") {
                        throw new Error(route + " password visibility control did not reveal the password field.");
                    }
                    await page.locator(".password-toggle").click();
                    if (await password.getAttribute("type") !== "password") {
                        throw new Error(route + " password visibility control did not conceal the password field.");
                    }
                }
            }
            if (errors.length) throw new Error("Browser errors on /" + locale.code + "/admin/login: " + errors.join("; "));
            await context.close();
        }
        process.stdout.write("PASS admin login: seven desktop viewports (1024px and wider), English and Arabic RTL, validation errors and password visibility\n");
    }

    const routes = [
        { path: "/fr/merchant/apply", token: "customer-token", heading: "Configurez votre commerce" },
        { path: "/en/merchant/orders", token: "merchant-token", heading: "Orders" , compact: true },
        { path: "/en/merchant/reservations/scan", token: "merchant-token", heading: "Validate a pickup" , compact: true },
        { path: "/en/merchant/staff", token: "merchant-token", heading: "Staff" , compact: true },
        { path: "/en/merchant/sales", token: "merchant-token", heading: "Sales" , compact: true },
        { path: "/en/admin/merchant-review", token: "admin-token", heading: "Merchant review", adminPage: true },
        { path: "/fr/admin/merchant-review", token: "admin-token", heading: "Revue des commerces", adminPage: true },
        { path: "/ar/admin/merchant-review", token: "admin-token", heading: "مراجعة المتاجر", direction: "rtl", adminPage: true },
        { path: "/en/admin/offer-moderation", token: "admin-token", heading: "Offer moderation", adminPage: true },
        { path: "/fr/admin/offer-moderation", token: "admin-token", heading: "Modération des offres", adminPage: true },
        { path: "/ar/admin/offer-moderation", token: "admin-token", heading: "مراجعة العروض", direction: "rtl", adminPage: true },
        { path: "/en/admin/support-cases", token: "support-token", heading: "Support cases", compact: true, adminPage: true },
        { path: "/fr/admin/support-cases", token: "support-token", heading: "Dossiers support", compact: true, adminPage: true },
        { path: "/ar/admin/support-cases", token: "support-token", heading: "طلبات الدعم", direction: "rtl", compact: true, adminPage: true },
        { path: "/en/admin/audit-log", token: "admin-token", heading: "Audit log", adminPage: true },
        { path: "/fr/admin/audit-log", token: "admin-token", heading: "Journal d’audit", adminPage: true },
        { path: "/ar/admin/audit-log", token: "admin-token", heading: "سجل التدقيق", direction: "rtl", adminPage: true },
        { path: "/fr/reservations", token: "customer-token", heading: "Mes réservations" },
        { path: "/ar/reservations", token: "customer-token", heading: "حجوزاتي", direction: "rtl", directionSelector: '[lang="ar"]' },
        { path: "/fr/account", token: "customer-token", heading: "Profil et paramètres" },
        { path: "/ar/account", token: "customer-token", heading: "الملف الشخصي والإعدادات", direction: "rtl", directionSelector: '[lang="ar"]' },
        { path: "/fr/offers", token: "customer-token", heading: "Paniers près de chez vous" },
        { path: "/ar/offers", token: "customer-token", heading: "سلال بالقرب منك", direction: "rtl", directionSelector: '[lang="ar"]' },
    ];
    for (const route of routes) {
        const context = await loginContext(browser, route.token);
        const page = await context.newPage();
        const errors = [];
        page.on("pageerror", error => errors.push(error.message));
        const routeSizes = route.adminPage ? adminDesktopSizes : sizes;
        for (const size of routeSizes) {
            await page.setViewportSize(size);
            const reservationRequestCount = requests.filter(item => item.path === "/reservations").length;
            await page.goto(origin + route.path, { waitUntil: "networkidle", timeout: 30000 });
            try {
                await page.getByText(route.heading, { exact: true }).locator("visible=true").first().waitFor({ state: "visible", timeout: 15000 });
                if (route.path === "/fr/merchant/apply" && await page.locator(".ws-sidebar").count()) {
                    throw new Error("Unapproved merchant applicants must not see the merchant workspace sidebar.");
                }
                if (route.path === "/en/admin/merchant-review") {
                    const documentReview = page.getByTestId("merchant-document-review");
                    await documentReview.waitFor({ state: "visible" });
                    const cnieOption = documentReview.locator('input[type="checkbox"][value="CNIE"]');
                    await cnieOption.check();
                    if (!(await cnieOption.isChecked())) throw new Error("CNIE must be selected before requesting it.");
                    const requestType = documentReview.locator(".instructionTop select");
                    const instructions = documentReview.locator(".instructionEditor textarea");
                    await instructions.waitFor({ state: "visible" });
                    const textareaCount = await documentReview.locator("textarea").count();
                    if (textareaCount < 1) throw new Error("Document instructions must be available after selecting a document.");
                    const resizeModes = await documentReview.locator("textarea").evaluateAll(elements => elements.map(element => getComputedStyle(element).resize));
                    if (resizeModes.some(mode => mode !== "none")) throw new Error("Document request textareas must not be user-resizable: " + JSON.stringify(resizeModes));
                    const instructionTerms = route.path.startsWith("/fr/")
                        ? { identity: "carte nationale", register: "registre de commerce", company: "identifiant commun" }
                        : route.path.startsWith("/ar/")
                            ? { identity: "البطاقة الوطنية", register: "السجل التجاري", company: "المعرف الموحد" }
                            : { identity: "national identity card", register: "commercial register", company: "common company identifier" };
                    const initialInstructions = await instructions.inputValue();
                    if (!initialInstructions.toLowerCase().includes(instructionTerms.identity.toLowerCase())) throw new Error("CNIE instructions must be suggested in the active locale.");
                    const rcOption = documentReview.locator('input[type="checkbox"][value="RC"]');
                    await rcOption.check();
                    if (!(await rcOption.isChecked())) throw new Error("Commercial register must be selectable.");
                    await requestType.selectOption("RC");
                    if (!(await instructions.inputValue()).toLowerCase().includes(instructionTerms.register.toLowerCase())) throw new Error("Commercial-register instructions must change with the selected document in the active locale.");
                    const iceOption = documentReview.locator('input[type="checkbox"][value="ICE"]');
                    await iceOption.check();
                    if (!(await iceOption.isChecked())) throw new Error("Company identifier must be selectable.");
                    await requestType.selectOption("ICE");
                    if (!(await instructions.inputValue()).toLowerCase().includes(instructionTerms.company.toLowerCase())) throw new Error("ICE instructions must change with the selected document in the active locale.");
                    const selectBounds = await requestType.boundingBox();
                    const instructionsBounds = await instructions.boundingBox();
                    const requestLayout = {
                        selectBottom: selectBounds?.y + (selectBounds?.height ?? 0),
                        textareaTop: instructionsBounds?.y,
                        textareaHeight: instructionsBounds?.height ?? 0
                    };
                    if (requestLayout.textareaTop < requestLayout.selectBottom || requestLayout.textareaHeight < 180) {
                        throw new Error("Document type and instructions must stack vertically with a spacious instructions field: " + JSON.stringify(requestLayout));
                    }
                }
            } catch (cause) {
                const failure = cause instanceof Error ? cause.message : String(cause);
                const matches = await page.getByText(route.heading, { exact: true }).evaluateAll(els => els.map(e => ({
                    tag: e.tagName,
                    cls: String(e.className).slice(0, 80),
                    rect: e.getBoundingClientRect().toJSON(),
                    display: getComputedStyle(e).display,
                    visibility: getComputedStyle(e).visibility,
                })));
                console.log("VIEWPORT", size.width + "x" + size.height, JSON.stringify(matches, null, 2));
                const bodyText = (await page.locator("body").innerText()).slice(0, 1200);
                throw new Error(`Workspace did not render ${route.path}; failure=${failure}; current URL=${page.url()}; body=${bodyText}; backend requests=${JSON.stringify(requests.slice(-12))}`);
            }
            await page.evaluate(() => window.scrollTo(0, 0));
            await assertNoHorizontalOverflow(page, route.path, size.width);
            if (route.adminPage && !route.path.endsWith("/admin/audit-log")) {
                const search = page.getByTestId("admin-console-search");
                await search.getByTestId("admin-global-search").waitFor({ state: "visible" });
                const searchBounds = await search.boundingBox();
                if (!searchBounds || (size.width < 900 && searchBounds.width < size.width - 64)) {
                    throw new Error(`Admin search must remain visible and full-width at ${size.width}px on ${route.path}: ${JSON.stringify(searchBounds)}`);
                }
            }
            if (size.width === 1366 && route.path.endsWith("/admin/merchant-review")) {
                await openMerchantVerifyMode(page);
            }
            if (size.width === 1366 && route.path.endsWith("/admin/support-cases")) {
                await page.getByTestId("support-case-row").first().click();
                await page.locator('[data-testid="support-case-detail"] h2').waitFor({ state: "visible" });
            }
            if (route.adminPage) await assertAdminStatusControls(page, route.path, size.width, size.height);
            if (route.path.endsWith("/admin/merchant-review") && size.width >= 1280) await assertMerchantReviewLayout(page, size.width, size.height);
            if (route.path.endsWith("/admin/offer-moderation")) {
                await assertOfferModerationLayout(page, size.width, size.height);
                await page.getByTestId("offer-food-safety-alert").waitFor({ state: "visible" });
                const longTitle = "Family breakfast basket with assorted bakery items, fresh fruit and detailed allergen information";
                await page.getByTestId("offer-queue").getByRole("button").filter({ hasText: longTitle }).click();
                await page.getByTestId("offer-food-safety-alert").waitFor({ state: "visible" });
                const selectedTitle = page.getByTestId("offer-detail-panel").locator("h2").first();
                await selectedTitle.waitFor({ state: "visible" });
                const renderedTitle = (await selectedTitle.innerText()).trim();
                if (renderedTitle !== longTitle) {
                    throw new Error(`Long offer title was not selected at ${size.width}x${size.height}: ${renderedTitle}`);
                }
                await assertNoHorizontalOverflow(page, route.path, size.width);
                if (size.width >= 1100) await assertOfferDecisionAccessible(page, size.width, size.height);
                const locale = route.path.split("/")[1];
                await page.screenshot({
                    path: join("artifacts/browser-screenshots", `offer-moderation-long-title-${locale}-${size.width}x${size.height}.png`),
                    animations: "disabled",
                });
            }
            if (route.path.endsWith("/admin/support-cases")) {
                const supportLayout = await page.evaluate(() => {
                    const detail = document.querySelector('[data-testid="support-case-detail"]');
                    const history = document.querySelector('[data-testid="support-case-history"]');
                    const composer = document.querySelector('[data-testid="support-message-composer"]');
                    if (!detail || !history || !composer) return { missingRegion: true };
                    const panel = detail.getBoundingClientRect();
                    const reply = composer.getBoundingClientRect();
                    const picker = detail.parentElement?.children[0];
                    const pickerBottom = picker?.getBoundingClientRect().bottom ?? null;
                    const style = getComputedStyle(detail);
                    const historyStyle = getComputedStyle(history);
                    return {
                        missingRegion: false,
                        panelBottom: panel.bottom,
                        composerBottom: reply.bottom,
                        detailTop: panel.top,
                        pickerBottom,
                        documentHeight: document.documentElement.scrollHeight,
                        viewportHeight: innerHeight,
                        detailOverflow: style.overflowY,
                        historyOverflow: historyStyle.overflowY,
                    };
                });
                if (supportLayout.missingRegion || supportLayout.composerBottom > supportLayout.panelBottom + 1) {
                    throw new Error(`Support composer escaped its detail panel at ${size.width}x${size.height}: ${JSON.stringify(supportLayout)}`);
                }
                if (size.width >= 900) await assertSupportTimelineVisible(page, size.width, size.height);
                if (size.width < 900 && supportLayout.pickerBottom !== null
                    && supportLayout.detailTop < supportLayout.pickerBottom - 1) {
                    throw new Error(`Support detail must stack below the case picker at ${size.width}px: ${JSON.stringify(supportLayout)}`);
                }
                if (size.width >= 900 && (supportLayout.documentHeight > size.height + 1
                    || supportLayout.detailOverflow !== "hidden" || supportLayout.historyOverflow !== "auto"
                    || supportLayout.panelBottom > size.height + 1)) {
                    throw new Error(`Desktop support layout/scroll ownership failed at ${size.width}x${size.height}: ${JSON.stringify(supportLayout)}`);
                }
            }
            if (route.direction) {
                const direction = await page.locator(route.directionSelector ?? ".kulhaAdminShell").getAttribute("dir");
                if (direction !== route.direction) throw new Error(`${route.path} expected dir=${route.direction}, received ${direction}.`);
            }
            const screenshotName = `${route.path.replace(/^\/+/, "").replaceAll("/", "-")}-${size.width}x${size.height}.png`;
            if (route.token === "customer-token" && route.path.endsWith("/reservations")) {
                await waitForBackendRequest(item => item.path === "/reservations" && item.query.includes("status=cancelled"), "Customer reservation list");
                const count = requests.filter(item => item.path === "/reservations").length - reservationRequestCount;
                if (count !== 3) throw new Error(`${route.path} expected 3 reservation list requests, observed ${count}.`);
            }
            if (route.path.endsWith("/admin/audit-log")) {
                const events = page.getByTestId("audit-record-row");
                if (await events.count() < 7) throw new Error(route.path + " must render at least seven populated audit events.");
                await events.last().click();
                await page.getByTestId("audit-record-header").waitFor({ state: "visible" });
                const detailText = await page.getByTestId("audit-record-detail").innerText();
                if (detailText.length < 180) throw new Error(route.path + " selected audit detail did not render the long record fields.");
                if (size.width >= 900) await assertAuditExplorerLayout(page, size.width, size.height);
            }
            await page.evaluate(() => window.scrollTo(0, 0));
            await page.screenshot({ path: join("artifacts/browser-screenshots", screenshotName), animations: "disabled" });
            if (size.width === 1366 && size.height === 768 && route.path.includes("/admin/")) {
                const fullName = route.path.replace(/^\/+/, "").replaceAll("/", "-");
                await page.screenshot({
                    path: join("artifacts/browser-screenshots", `${fullName}-full-1366x768.png`),
                    animations: "disabled",
                    fullPage: true,
                });
                const search = page.getByTestId("admin-global-search");
                await search.fill("no matching KULHA record");
                if (route.path.endsWith("/audit-log")) {
                    await page.waitForFunction(() => document.querySelectorAll('[data-testid="audit-record-row"]').length === 0, undefined, { timeout: 8000 });
                } else {
                    await page.waitForTimeout(450);
                }
                const emptyCounts = await page.evaluate(() => ({
                    merchants: document.querySelector('[data-testid="merchant-review-list"]')?.children.length ?? null,
                    offers: document.querySelector('[data-testid="offer-queue"]')?.children.length ?? null,
                    support: document.querySelectorAll('[data-testid="support-case-row"]').length,
                    audit: document.querySelectorAll('[data-testid="audit-record-row"]').length
                }));
                const emptyCount = route.path.endsWith("/merchant-review") ? emptyCounts.merchants
                    : route.path.endsWith("/offer-moderation") ? emptyCounts.offers
                        : route.path.endsWith("/support-cases") ? emptyCounts.support : emptyCounts.audit;
                if (emptyCount !== 0) throw new Error(route.path + " empty-state search returned " + emptyCount + " rows.");
                await page.screenshot({
                    path: join("artifacts/browser-screenshots", `${route.path.replace(/^\/+/, "").replaceAll("/", "-")}-empty-state-1366x768.png`),
                    animations: "disabled",
                });
                await search.fill("");
            }
            if (route.compact && size.width >= 1024 && size.height <= 768) {
                await assertCompactWorkspaceFits(page, route.path, size.width, size.height);
            }
        }
        if (errors.length) throw new Error(`Browser errors on ${route.path}: ${errors.join("; ")}`);
        await context.close();
        process.stdout.write(`PASS viewport matrix: ${route.path}\n`);
    }

    {
        const context = await loginContext(browser, "customer-token", { width: 390, height: 844 });
        const page = await context.newPage();
        await page.goto(origin + "/en/merchant/dashboard", { waitUntil: "networkidle" });
        await page.waitForURL("**/en/merchant/apply");
        const form = page.getByTestId("merchant-application-form");
        await form.waitFor({ state: "visible" });
        const bakery = page.getByRole("radio", { name: "Bakery" });
        await bakery.focus();
        await bakery.press("ArrowRight");
        if (await page.getByRole("radio", { name: "Café" }).getAttribute("aria-checked") !== "true") {
            throw new Error("Business type radio group did not move to the next option with ArrowRight.");
        }
        await page.getByRole("radio", { name: "Café" }).press("Home");
        if (await bakery.getAttribute("aria-checked") !== "true") {
            throw new Error("Business type radio group did not move to the first option with Home.");
        }
        await page.getByLabel("Shop name").fill("Boulangerie Atlas");
        await page.getByRole("button", { name: "Continue" }).click();
        await page.getByLabel("Street address").fill("24 Avenue Hassan II");
        await page.getByLabel("City").fill("Casablanca");
        // A number that is not Moroccan is refused with a message that shows a valid example.
        await page.getByLabel("Phone number").fill("123456790");
        await page.getByRole("button", { name: "Continue" }).click();
        await page.getByRole("alert").filter({ hasText: "valid Moroccan phone number" }).waitFor({ state: "visible" });
        await page.getByLabel("Phone number").fill("+212 6 12 34 56 78");
        await page.getByRole("button", { name: "Continue" }).click();
        await page.getByRole("button", { name: "Continue" }).click();
        await page.getByLabel("National identity card (CNIE)").setInputFiles({ name: "cnie.png", mimeType: "image/png", buffer: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]) });
        await page.locator(".uploadFileMeta").waitFor({ state: "visible" });
        await page.getByRole("button", { name: "Submit shop application" }).click();
        await waitForBackendRequest(item => item.method === "POST" && item.path === "/merchants/apply", "Merchant application submission");
        await waitForBackendRequest(item => item.method === "POST" && item.path === "/merchants/me/document-requests", "Initial CNIE request");
        await waitForBackendRequest(item => item.method === "POST" && /^\/merchants\/me\/document-requests\/.+\/documents$/.test(item.path), "CNIE upload");
        await page.getByRole("heading", { name: "Application under review" }).waitFor({ state: "visible" });
        await assertNoHorizontalOverflow(page, "/en/merchant/apply", 390);
        await page.goto(origin + "/ar/merchant/apply", { waitUntil: "domcontentloaded" });
        await page.locator('[data-testid="merchant-pending"][dir="rtl"]').waitFor({ state: "visible" });
        await assertNoHorizontalOverflow(page, "/ar/merchant/apply", 390);

        const adminContext = await loginContext(browser, "admin-token", { width: 1366, height: 768 });
        const adminPage = await adminContext.newPage();
        await adminPage.goto(origin + "/en/admin/merchant-review", { waitUntil: "networkidle" });
        const firstReview = await openMerchantVerifyMode(adminPage);
        await adminPage.locator('[data-testid="merchant-document-review"] input[type="checkbox"][value="RC"]').check();
        await adminPage.getByRole("button", { name: "Send selected requests" }).click();
        await waitForBackendRequest(item => item.method === "POST" && /^\/admin\/merchants\/.+\/document-requests$/.test(item.path), "Admin document request");
        await adminPage.getByText("Commercial register (RC)", { exact: true }).first().waitFor({ state: "visible" });
        if (!(await adminPage.locator('[data-testid="merchant-document-review"] input[type="checkbox"][value="RC"]').isDisabled())) throw new Error("A document type remains selectable after its request was sent.");
        const informationDecision = adminPage.getByTestId("merchant-review-decision");
        await informationDecision.getByRole("button", { name: "Request information" }).click();
        await informationDecision.getByLabel("Reason (required)").fill("Please confirm the pickup entrance address.");
        await adminPage.getByTestId("merchant-review-footer").getByRole("button", { name: "Submit decision" }).click();
        await waitForBackendRequest(item => item.method === "POST" && item.path.endsWith("/request-information"), "Merchant information request");
        await adminContext.close();

        await page.goto(origin + "/en/merchant/apply", { waitUntil: "networkidle" });
        await page.getByTestId("merchant-application-form").waitFor({ state: "visible" });
        await page.getByText("Please confirm the pickup entrance address.").waitFor({ state: "visible" });
        await page.getByLabel("Shop name").fill("Boulangerie Atlas Centre");
        await page.getByRole("button", { name: "Continue" }).click();
        await page.getByLabel("Street address").fill("24 Avenue Hassan II, entrée côté jardin");
        await page.getByRole("button", { name: "Continue" }).click();
        await page.getByRole("button", { name: "Continue" }).click();
        await page.getByRole("button", { name: "Continue" }).click();
        const eventStreamsBeforeResubmission = requests.filter(item => item.method === "GET" && item.path === "/merchants/me/events").length;
        await page.getByRole("button", { name: "Update and resubmit application" }).click();
        await waitForBackendRequest(item => item.method === "PUT" && item.path === "/merchants/me", "Merchant application resubmission");
        await page.getByRole("heading", { name: "Application under review" }).waitFor({ state: "visible" });
        await waitForBackendRequest(item => item.method === "GET" && item.path === "/merchants/me/events" && requests.filter(request => request.method === "GET" && request.path === "/merchants/me/events").length > eventStreamsBeforeResubmission, "Merchant status event stream");
        if (merchantEventSubscribers.size === 0) throw new Error("The pending merchant page did not keep an approval event stream open.");

        const approvalContext = await loginContext(browser, "admin-token", { width: 1366, height: 768 });
        const approvalPage = await approvalContext.newPage();
        await approvalPage.goto(origin + "/en/admin/merchant-review", { waitUntil: "networkidle" });
        const approvalWorkflow = await openMerchantVerifyMode(approvalPage);
        const checks = approvalWorkflow.locator('input[type="checkbox"]');
        for (let index = 0; index < 3; index += 1) await checks.nth(index).check();
        const approvalDecision = approvalPage.getByTestId("merchant-review-decision");
        await approvalDecision.getByRole("button", { name: "Approve" }).click();
        await approvalDecision.getByLabel("Reason (required)").fill("Business identity, owner contact and pickup address verified.");
        await approvalPage.getByTestId("merchant-review-footer").getByRole("button", { name: "Submit decision" }).click();
        await waitForBackendRequest(item => item.method === "POST" && item.path.endsWith("/approve"), "Merchant application approval");
        await approvalContext.close();

        await page.getByRole("heading", { name: "Your shop is approved" }).waitFor({ state: "visible", timeout: 10000 });
        if (merchantApplication.status !== "APPROVED") throw new Error("Merchant application did not reach APPROVED after the admin decision.");
        await page.screenshot({
            path: join("artifacts/browser-screenshots", "merchant-application-approved-390x844.png"),
            animations: "disabled",
        });
        await page.waitForURL("**/en/merchant/dashboard", { timeout: 10000 });
        await waitForBackendRequest(item => item.method === "GET" && item.path === "/merchants/me/workspace", "Approved merchant workspace");
        await context.close();
        process.stdout.write("PASS merchant onboarding: customer redirect, accessible type selection, FR/AR RTL, information request, resubmission, approval and merchant workspace activation\n");
    }

    // Orders: the status filter changes the backend query, not just the selected tab.
    {
        const context = await loginContext(browser, "merchant-token");
        const page = await context.newPage();
        await page.goto(origin + "/en/merchant/orders", { waitUntil: "networkidle" });
        await page.getByRole("button", { name: "To collect" }).click();
        await page.getByRole("heading", { name: "Orders" }).waitFor();
        if (!requests.some(item => item.path === "/merchants/me/orders" && item.query.includes("filter=TO_COLLECT"))) {
            throw new Error("Orders filter did not request TO_COLLECT records.");
        }
        await context.close();
    }

    // Staff: grant access and change an existing staff member's permissions.
    {
        staff = [];
        const context = await loginContext(browser, "merchant-token");
        const page = await context.newPage();
        await page.goto(origin + "/en/merchant/staff", { waitUntil: "networkidle" });
        await page.getByLabel("Email address").fill("new-staff@kulha.test");
        await page.getByLabel("Create and edit offers").check();
        await page.getByRole("button", { name: "Grant access" }).click();
        await page.getByText("new-staff@kulha.test").waitFor({ state: "visible" });
        const offersPermission = page.getByLabel("Create and edit offers").first();
        if (!(await offersPermission.isChecked())) throw new Error("Staff offer permission was not persisted.");
        await waitForBackendRequest(item => item.method === "POST" && item.path === "/merchants/me/staff", "Staff grant action");
        await context.close();
    }

    // Sales: export is a real browser download from the streamed same-origin endpoint.
    {
        const context = await loginContext(browser, "merchant-token");
        const page = await context.newPage();
        await page.goto(origin + "/en/merchant/sales", { waitUntil: "networkidle" });
        const downloadPromise = page.waitForEvent("download");
        await page.getByRole("button", { name: "Export CSV" }).click();
        const download = await downloadPromise;
        if (download.suggestedFilename() !== "kulha-sales.csv") throw new Error("Merchant sales CSV download failed.");
        await context.close();
    }

    // Pickup: preview and explicit confirmation are separate steps.
    {
        const context = await loginContext(browser, "merchant-token");
        const page = await context.newPage();
        await page.goto(origin + "/en/merchant/reservations/scan", { waitUntil: "networkidle" });
        await page.getByLabel("Reservation reference").fill("KULHA-SMOKE-001");
        await page.getByLabel("Pickup code").fill("ABCD");
        await page.getByRole("button", { name: "Check code" }).click();
        await page.getByText("Valid pickup").waitFor({ state: "visible" });
        await page.getByRole("button", { name: "Confirm handover" }).click();
        await page.getByRole("heading", { name: "Basket handed to customer" }).waitFor({ state: "visible" });
        await assertNoHorizontalOverflow(page, "/en/merchant/reservations/scan", 390);
        await context.close();
    }

    {
        const context = await loginContext(browser, "admin-token", { width: 1366, height: 768 });
        const page = await context.newPage();
        await page.goto(origin + "/en/admin", { waitUntil: "networkidle" });
        const merchantLink = page.locator('a[href*="/admin/merchant-review?page=1"]').first();
        const merchantName = await merchantLink.locator("strong").innerText();
        await merchantLink.click();
        await page.getByTestId("merchant-review-detail-panel").getByText(merchantName, { exact: true }).waitFor({ state: "visible" });
        await page.goto(origin + "/en/admin", { waitUntil: "networkidle" });
        const offerLink = page.locator('a[href*="/admin/offer-moderation?page=1"]').first();
        const offerTitle = await offerLink.locator("strong").innerText();
        await offerLink.click();
        await page.getByTestId("offer-detail-panel").getByText(offerTitle, { exact: true }).waitFor({ state: "visible" });
        await page.goto(origin + "/en/admin", { waitUntil: "networkidle" });
        const caseLink = page.locator('a[href*="/admin/support-cases?page=1"]').first();
        const caseSubject = await caseLink.locator("strong").innerText();
        await caseLink.click();
        await page.getByTestId("support-case-detail").getByText(caseSubject, { exact: true }).waitFor({ state: "visible" });
        await page.goto(origin + "/en/admin", { waitUntil: "networkidle" });
        await page.getByLabel("Language").selectOption("fr");
        await page.waitForURL("**/admin");
        await page.getByTestId("admin-today-workspace").waitFor({ state: "visible" });
        await context.close();
    }

    // Merchant review: checklist gates approval; the decision is submitted with a reason.
    {
        merchantStatus = "PENDING";
        merchant.status = merchantStatus;
        const context = await loginContext(browser, "admin-token", { width: 1366, height: 768 });
        const page = await context.newPage();
        await page.goto(origin + "/en/admin/merchant-review", { waitUntil: "networkidle" });
        const inlineReview = await openMerchantVerifyMode(page);
        const checkboxes = inlineReview.locator('input[type="checkbox"]');
        for (let index = 0; index < 3; index += 1) await checkboxes.nth(index).check();
        await inlineReview.getByRole("button", { name: "Approve" }).click();
        await inlineReview.getByLabel("Reason (required)").fill("Verified during browser workflow test.");
        await page.getByTestId("merchant-review-footer").getByRole("button", { name: "Submit decision" }).click();
        await waitForBackendRequest(item => item.method === "POST" && item.path.endsWith("/approve"), "Merchant approval");
        await context.close();
    }

    // Offer moderation: the selected action and mandatory reason are submitted.
    {
        offerStatus = "PUBLISHED";
        const context = await loginContext(browser, "admin-token", { width: 1366, height: 768 });
        const page = await context.newPage();
        await page.goto(origin + "/en/admin/offer-moderation", { waitUntil: "networkidle" });
        await setOfferViewMode(page, "write");
        const inlineOffer = page.getByTestId("offer-write-pane");
        await inlineOffer.locator('[data-action="suspend"]').click();
        await inlineOffer.getByLabel("Reason (required)").fill("Allergen information needs verification.");
        await page.getByTestId("offer-moderation-footer").getByRole("button", { name: "Record decision" }).click();
        await waitForBackendRequest(item => item.method === "POST" && item.path.endsWith("/suspend"), "Offer moderation action");
        await context.close();
    }

    // Support: assigned SUPPORT agent reveals PII only after a reason and resolves with a separate reason.
    {
        caseStatus = "OPEN";
        supportCase.status = caseStatus;
        const context = await loginContext(browser, "support-token", { width: 1366, height: 768 });
        const page = await context.newPage();
        await page.goto(origin + "/en/admin/support-cases", { waitUntil: "networkidle" });
        const history = page.locator('[data-testid="support-case-history"]');
        const composer = page.locator('[data-testid="support-message-composer"]');
        await history.waitFor({ state: "visible" });
        const shortLayout = await page.evaluate(() => {
            const detailNode = document.querySelector('[data-testid="support-case-detail"]');
            const historyNode = document.querySelector('[data-testid="support-case-history"]');
            const composerNode = document.querySelector('[data-testid="support-message-composer"]');
            const panel = detailNode.getBoundingClientRect();
            const reply = composerNode.getBoundingClientRect();
            return {
                documentHeight: document.documentElement.scrollHeight,
                viewportHeight: window.innerHeight,
                detailOverflow: getComputedStyle(detailNode).overflowY,
                historyOverflow: getComputedStyle(historyNode).overflowY,
                composerBottom: reply.bottom,
                detailBottom: panel.bottom,
                textareaHeight: composerNode.querySelector("textarea").getBoundingClientRect().height,
            };
        });
        if (shortLayout.documentHeight > shortLayout.viewportHeight + 1
            || shortLayout.detailOverflow !== "hidden"
            || shortLayout.historyOverflow !== "auto"
            || shortLayout.composerBottom > shortLayout.detailBottom + 1
            || shortLayout.textareaHeight > 140) {
            throw new Error(`Short support conversation layout failed: ${JSON.stringify(shortLayout)}`);
        }

        // Long history must scroll inside .caseHistory; the detail panel and composer stay fixed.
        timeline = Array.from({ length: 48 }, (_, index) => ({
            id: `00000000-0000-4000-8000-${String(300 + index).padStart(12, "0")}`,
            authorType: index % 2 ? "AGENT" : "CUSTOMER",
            authorUserId: index % 2 ? actorId : customerId,
            authorLabel: index % 2 ? "Support Agent" : "Customer",
            visibility: "CUSTOMER",
            message: `Conversation history entry ${index + 1}: ${"The complete case discussion remains available to the support team. ".repeat(3)}`,
            createdAt: new Date(Date.now() - (48 - index) * 60000).toISOString(),
        }));
        await page.reload({ waitUntil: "networkidle" });
        await history.waitFor({ state: "visible" });
        const longLayout = await page.evaluate(() => {
            const detailNode = document.querySelector('[data-testid="support-case-detail"]');
            const historyNode = document.querySelector('[data-testid="support-case-history"]');
            const composerNode = document.querySelector('[data-testid="support-message-composer"]');
            const detailRect = detailNode.getBoundingClientRect();
            const composerRect = composerNode.getBoundingClientRect();
            return {
                documentHeight: document.documentElement.scrollHeight,
                viewportHeight: window.innerHeight,
                detailClient: detailNode.clientHeight,
                detailScroll: detailNode.scrollHeight,
                historyClient: historyNode.clientHeight,
                historyScroll: historyNode.scrollHeight,
                historyOverflow: getComputedStyle(historyNode).overflowY,
                composerTop: composerRect.top,
                composerBottom: composerRect.bottom,
                detailTop: detailRect.top,
                detailBottom: detailRect.bottom,
            };
        });
        if (longLayout.documentHeight > longLayout.viewportHeight + 1
            || longLayout.detailScroll > longLayout.detailClient + 2
            || longLayout.historyScroll <= longLayout.historyClient + 2
            || longLayout.historyOverflow !== "auto"
            || longLayout.composerBottom > longLayout.detailBottom + 1
            || longLayout.composerTop < longLayout.detailTop - 1) {
            throw new Error(`Long support conversation layout failed: ${JSON.stringify(longLayout)}`);
        }
        await history.evaluate(element => { element.scrollTop = element.scrollHeight; });
        const composerAfterScroll = await composer.boundingBox();
        if (!composerAfterScroll || composerAfterScroll.y + composerAfterScroll.height > longLayout.detailBottom + 1) {
            throw new Error("Reply composer moved outside the detail panel while scrolling the conversation.");
        }
        await composer.locator("textarea").fill("Reply sent from the long-conversation browser test.");
        await composer.locator('button[type="submit"]').click();
        await waitForBackendRequest(item => item.method === "POST" && item.path.endsWith("/messages"), "Support reply submission");
        await page.getByText("Reply sent from the long-conversation browser test.").waitFor({ state: "visible" });

        // Repeat the long-history behavior at every required viewport. Desktop scroll
        // stays in history; narrow layouts retain ordinary document scrolling.
        for (const size of adminDesktopSizes) {
            await page.setViewportSize(size);
            await page.reload({ waitUntil: "networkidle" });
            const matrixLayout = await page.evaluate(() => {
                const detailNode = document.querySelector('[data-testid="support-case-detail"]');
                const historyNode = document.querySelector('[data-testid="support-case-history"]');
                const composerNode = document.querySelector('[data-testid="support-message-composer"]');
                const detailRect = detailNode.getBoundingClientRect();
                const composerRect = composerNode.getBoundingClientRect();
                return {
                    viewportHeight: innerHeight,
                    documentHeight: document.documentElement.scrollHeight,
                    detailClient: detailNode.clientHeight,
                    detailScroll: detailNode.scrollHeight,
                    detailBottom: detailRect.bottom,
                    composerBottom: composerRect.bottom,
                    historyClient: historyNode.clientHeight,
                    historyScroll: historyNode.scrollHeight,
                    historyOverflow: getComputedStyle(historyNode).overflowY,
                    detailOverflow: getComputedStyle(detailNode).overflowY,
                    firstEntry: historyNode.textContent.includes("Conversation history entry 1"),
                    lastEntry: historyNode.textContent.includes("Conversation history entry 48"),
                };
            });
            if (matrixLayout.composerBottom > matrixLayout.detailBottom + 1
                || !matrixLayout.firstEntry || !matrixLayout.lastEntry) {
                throw new Error(`Long support conversation content/composer failed at ${size.width}x${size.height}: ${JSON.stringify(matrixLayout)}`);
            }
            if (size.width >= 900) {
                if (matrixLayout.documentHeight > size.height + 1
                    || matrixLayout.detailScroll > matrixLayout.detailClient + 2
                    || matrixLayout.historyScroll <= matrixLayout.historyClient + 2
                    || matrixLayout.historyOverflow !== "auto"
                    || matrixLayout.detailOverflow !== "hidden"
                    || matrixLayout.detailBottom > size.height + 1) {
                    throw new Error(`Long desktop history scroll ownership failed at ${size.width}x${size.height}: ${JSON.stringify(matrixLayout)}`);
                }
            }
        }
        await page.setViewportSize({ width: 1366, height: 768 });
        await page.reload({ waitUntil: "networkidle" });
        await page.getByLabel("Reason for viewing customer details (required)").fill("Confirming a food-safety complaint.");
        await page.getByRole("button", { name: "Reveal" }).click();
        await page.getByText("customer@kulha.test").waitFor({ state: "visible" });
        await page.getByLabel(/Reason for the action/).fill("Food-safety case reviewed and resolved.");
        await page.getByRole("button", { name: "Resolve case" }).click();
        await waitForBackendRequest(item => item.method === "POST" && item.path.endsWith("/reveal-customer"), "Support customer disclosure");
        await waitForBackendRequest(item => item.method === "POST" && item.path.endsWith("/actions"), "Support case resolution");
        await context.close();
    }

    // Audit export is an actual download.
    {
        const context = await loginContext(browser, "admin-token", { width: 1366, height: 768 });
        const page = await context.newPage();
        await page.goto(origin + "/en/admin/audit-log", { waitUntil: "networkidle" });
        const downloadPromise = page.waitForEvent("download");
        await page.getByRole("button", { name: "Export CSV" }).click();
        const download = await downloadPromise;
        if (download.suggestedFilename() !== "kulha-audit-log.csv") throw new Error("Audit CSV download failed.");
        await context.close();
    }

    // Arabic scanner keeps RTL direction and fits a narrow phone viewport.
    {
        const context = await loginContext(browser, "merchant-token");
        const page = await context.newPage();
        await page.goto(origin + "/ar/merchant/reservations/scan", { waitUntil: "networkidle" });
        const direction = await page.locator('#contenu main[lang="ar"]').getAttribute("dir");
        await assertNoHorizontalOverflow(page, "/ar/merchant/reservations/scan", 390);
        if (direction !== "rtl") throw new Error("Arabic pickup scanner is not RTL.");
        await context.close();
    }

    process.stdout.write("PASS merchant order filtering, staff permissions, sales download and pickup handover\n");
    process.stdout.write("PASS admin merchant review, offer moderation, assigned support disclosure/resolution and audit download\n");
    process.stdout.write("PASS admin login screenshots/layout at seven desktop viewport widths, English and Arabic RTL\n");
    process.stdout.write("PASS admin moderation panels align at desktop viewports; pagination anchored; populated offer queue internally scrollable\n");
    process.stdout.write("PASS public, customer and merchant routes across the full responsive matrix; all /admin routes desktop-only at 1024px and wider; Arabic public/merchant RTL remains checked at 390px\n");
} finally {
    await browser?.close();
    stopApp();
    backend.close();
}
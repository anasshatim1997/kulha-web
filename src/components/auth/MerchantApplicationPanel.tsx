"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useSession } from "@/components/session/SessionProvider";
import { useToast } from "@/components/feedback/ToastProvider";
import { Alert } from "@/components/ui/Alert";
import { Button, LinkButton } from "@/components/ui/Button";
import { ApiError, api } from "@/lib/api/client";
import { describeError } from "@/lib/api/errors";
import { CustomerPreview, formatPreviewHours } from "@/components/merchant/shop-setup/CustomerPreview";
import { Clock3, MapPin, Phone } from "lucide-react";
import documentStyles from "@/components/merchant/MerchantDocumentCenter.module.css";
import { MerchantDocumentCenter, MerchantTeamMessageCard, type MerchantTeamMessage } from "@/components/merchant/MerchantDocumentCenter";
import { MerchantConsole } from "@/components/merchant/MerchantConsole";
import { SetupStepper } from "@/components/merchant/shop-setup/SetupStepper";
import { WeekHoursEditor } from "@/components/merchant/shop-setup/WeekHoursEditor";
import styles from "@/components/merchant/shop-setup/ShopSetup.module.css";
import { merchantCopy } from "@/lib/i18n/merchant-copy";
import { shopSetupCopy } from "@/lib/i18n/shop-setup-copy";
import { defaultWeek, describeStoredHours, parseWeek, serializeWeek, validateWeek, type DayKey, type WeekSchedule } from "@/lib/merchant/opening-hours";
import { localeFromPath, localePath } from "@/lib/navigation";
import type { SiteLocale } from "@/lib/i18n/site-copy";

type BusinessType = "BAKERY" | "CAFE" | "RESTAURANT" | "SUPERMARKET" | "OTHER";
type MerchantStatus = "PENDING" | "APPROVED" | "REJECTED" | "INFO_REQUIRED" | "SUSPENDED";
type MerchantRecord = {
    id: string;
    name: string;
    businessType: BusinessType;
    address: string;
    city: string;
    district: string | null;
    latitude: number | null;
    longitude: number | null;
    phone: string;
    openingHours: string;
    pickupInstructions: string | null;
    status: MerchantStatus;
    decisionReason: string | null;
    createdAt: string;
};
type MerchantFormValues = Omit<MerchantRecord, "id" | "status" | "decisionReason" | "createdAt" | "openingHours" | "district" | "pickupInstructions"> & { district: string; hours: WeekSchedule };
type TextFieldKey = "name" | "address" | "city" | "district" | "phone";
type FieldKey = TextFieldKey | "openingHours";
type FormErrors = Partial<Record<FieldKey, string>>;
type Copy = (typeof merchantCopy)[SiteLocale];

const emptyValues = (): MerchantFormValues => ({ name: "", businessType: "BAKERY", address: "", city: "", district: "", latitude: null, longitude: null, phone: "", hours: defaultWeek() });
const businessTypes: BusinessType[] = ["BAKERY", "CAFE", "RESTAURANT", "SUPERMARKET", "OTHER"];
const fieldIds: Record<FieldKey, string> = {
    name: "merchant-name", address: "merchant-address", city: "merchant-city", district: "merchant-district", phone: "merchant-phone", openingHours: "merchant-hours",
};
const STEP_FIELDS: FieldKey[][] = [["name"], ["address", "city", "phone"], ["openingHours"]];
const LAST_STEP = STEP_FIELDS.length - 1;

function validate(values: MerchantFormValues, t: Copy): { errors: FormErrors; hoursDay?: DayKey } {
    const errors: FormErrors = {};
    let hoursDay: DayKey | undefined;
    if (!values.name.trim() || values.name.length > 120) errors.name = t.required;
    if (!values.address.trim() || values.address.length > 255) errors.address = t.required;
    if (!values.city.trim() || values.city.length > 80) errors.city = t.required;
    if (values.district.length > 80) errors.district = t.required;
    if (!values.phone.trim() || values.phone.length > 30) errors.phone = t.required;
    else if (!/^[+0-9 ()-]{6,30}$/.test(values.phone.trim())) errors.phone = t.phoneError;
    const problem = validateWeek(values.hours);
    if (problem) {
        if (problem.code === "none") errors.openingHours = t.hoursNone;
        else {
            hoursDay = problem.day;
            errors.openingHours = (problem.code === "order" ? t.hoursOrder : t.hoursTime).replace("{day}", t.days[problem.day]);
        }
    }
    return { errors, hoursDay };
}

function pick(locale: SiteLocale, en: string, fr: string, ar: string) {
    return locale === "en" ? en : locale === "ar" ? ar : fr;
}

type GeoAddress = {
    house_number?: string;
    road?: string;
    pedestrian?: string;
    neighbourhood?: string;
    suburb?: string;
    quarter?: string;
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
    county?: string;
};

function addressFromGeo(geo: GeoAddress) {
    const street = [geo.house_number, geo.road ?? geo.pedestrian].filter(Boolean).join(" ");
    const area = geo.neighbourhood ?? geo.suburb ?? geo.quarter;
    const address = [street, area].filter(Boolean).join(", ").slice(0, 255);
    const city = (geo.city ?? geo.town ?? geo.village ?? geo.municipality ?? geo.county ?? "").slice(0, 80);
    return { address, city, district: (area ?? "").slice(0, 80) };
}

function Shell({ locale, children }: { locale: SiteLocale; children: ReactNode }) {
    return <div className="mw-shell" dir={locale === "ar" ? "rtl" : "ltr"}>{children}</div>;
}

function CheckIcon() {
    return (
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
    );
}

function Tracker({ t, current }: { t: Copy; current: 2 }) {
    const steps = [
        [t.trackSend, t.trackSendBody],
        [t.trackReview, t.trackReviewBody],
    ] as const;
    return (
        <ol className="mw-tracker" aria-label={t.trackerLabel}>
            {steps.map(([title, body], index) => {
                const number = index + 1;
                const done = number < current;
                const active = number === current;
                return (
                    <li key={title} className={`mw-step ${done ? "mw-step-done" : active ? "mw-step-current" : "mw-step-upcoming"}`} aria-current={active ? "step" : undefined}>
                        <span className="mw-step-mark" aria-hidden="true">{done ? <CheckIcon /> : number}</span>
                        <div className="mw-step-text"><strong>{title}</strong>{body && <span>{body}</span>}</div>
                    </li>
                );
            })}
        </ol>
    );
}

function Aside({ title, body, children }: { title: string; body?: string; children: ReactNode }) {
    return (
        <aside className="mw-aside">
            <div className="mw-aside-top">
                <h2 className="mw-aside-title">{title}</h2>
            </div>
            {body && <p className="mw-aside-body">{body}</p>}
            {children}
        </aside>
    );
}

function describedBy(id: string, hint?: string, error?: string) {
    return [error ? `${id}-error` : hint ? `${id}-hint` : null].filter(Boolean).join(" ") || undefined;
}

function ShopSummary({ merchant, t, locale, onEdit }: { merchant: MerchantRecord; t: Copy; locale: SiteLocale; onEdit?: () => void }) {
    const meta = t.types[merchant.businessType];
    return (
        <section className={documentStyles.shopSummary} aria-label={pick(locale, "Your shop", "Votre commerce", "متجرك")}>
            <div className={documentStyles.shopSummaryTop}>
                <p className={documentStyles.shopEyebrow}>{pick(locale, "YOUR SHOP", "VOTRE COMMERCE", "متجرك")}</p>
                {onEdit && <button type="button" className={documentStyles.shopEdit} onClick={onEdit}>✎ {pick(locale, "Edit my details", "Modifier mes informations", "تعديل معلوماتي")}</button>}
            </div>
            <h2 className={documentStyles.shopName}>{merchant.name}</h2>
            <p className={documentStyles.shopMeta}>{meta}</p>
            <dl className={documentStyles.shopDetails}>
                <div><dt><MapPin size={17} aria-hidden="true" /><span className={documentStyles.visuallyHidden}>{t.address}</span></dt><dd>{[merchant.address, merchant.district, merchant.city].filter(Boolean).flatMap((value) => value!.split(",").map((part) => part.trim())).filter((part, index, all) => Boolean(part) && all.findIndex((candidate) => candidate.toLocaleLowerCase() === part.toLocaleLowerCase()) === index).join(", ")}</dd></div>
                <div><dt><Phone size={17} aria-hidden="true" /><span className={documentStyles.visuallyHidden}>{t.phone}</span></dt><dd>{/^0[5-7]\d{8}$/.test(merchant.phone.replace(/[\s-]/g, "")) ? merchant.phone.replace(/[\s-]/g, "").replace(/^(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/, "$1 $2 $3 $4 $5") : merchant.phone}</dd></div>
                <div><dt><Clock3 size={17} aria-hidden="true" /><span className={documentStyles.visuallyHidden}>{t.openingHours}</span></dt><dd>{describeStoredHours(merchant.openingHours, t.daysShort, t.hoursClosed)}</dd></div>
            </dl>

        </section>
    );
}

export function MerchantApplicationPanel() {
    const pathname = usePathname();
    const locale = localeFromPath(pathname) as SiteLocale;
    const t: Copy = merchantCopy[locale];
    const { state } = useSession();
    const toast = useToast();
    const user = state.status === "authenticated" ? state.user : null;
    const [merchant, setMerchant] = useState<MerchantRecord | null>(null);
    const [editingShopInfo, setEditingShopInfo] = useState(false);
    const [documentWorkflowStatus, setDocumentWorkflowStatus] = useState<"LOADING" | "ERROR" | "ACTION_REQUIRED" | "RECEIVED" | "ACCEPTED">("LOADING");
    const [teamMessage, setTeamMessage] = useState<MerchantTeamMessage | null>(null);
    const [values, setValues] = useState<MerchantFormValues>(emptyValues);
    const [step, setStep] = useState(0);
    const [direction, setDirection] = useState<"forward" | "back">("forward");
    const [hoursTouched, setHoursTouched] = useState(false);
    const [hoursErrorDay, setHoursErrorDay] = useState<DayKey | undefined>(undefined);
    const [previousHours, setPreviousHours] = useState<string | null>(null);
    const [settledKey, setSettledKey] = useState<string | null>(null);
    const [loadFailure, setLoadFailure] = useState<{ key: string; message: string } | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [resending, setResending] = useState(false);
    const [fieldError, setFieldError] = useState<string | null>(null);
    const [errors, setErrors] = useState<FormErrors>({});
    const [reloadKey, setReloadKey] = useState(0);
    const [locating, setLocating] = useState(false);
    const [locateStatus, setLocateStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

    // Loading state is derived from "which request has settled" instead of being toggled inside the
    // effect, so a retry (reloadKey) or a different user automatically counts as loading again.
    const userId = user?.id ?? null;
    const emailVerified = Boolean(user?.emailVerified);
    const canLoad = state.status !== "loading" && userId !== null && emailVerified;
    const requestKey = canLoad ? `${userId}:${reloadKey}` : null;
    const loading = requestKey !== null && settledKey !== requestKey;
    const loadError = requestKey !== null && loadFailure?.key === requestKey ? loadFailure.message : null;

    useEffect(() => {
        if (requestKey === null) return;
        let active = true;
        api.get<MerchantRecord>("/merchants/me")
            .then((record) => {
                if (!active) return;
                setMerchant(record);
                const week = parseWeek(record.openingHours);
                setValues({
                    name: record.name,
                    businessType: record.businessType,
                    address: record.address,
                    city: record.city,
                    district: record.district ?? "",
                    latitude: record.latitude ?? null,
                    longitude: record.longitude ?? null,
                    phone: record.phone,
                    hours: week ?? defaultWeek(),
                });
                setHoursTouched(true);
                setPreviousHours(week ? null : record.openingHours);
            })
            .catch((error: unknown) => {
                if (!active) return;
                if (error instanceof ApiError && error.status === 404) {
                    setMerchant(null);
                    setValues(emptyValues());
                } else {
                    setLoadFailure({ key: requestKey, message: describeError(error) });
                }
            })
            .finally(() => { if (active) setSettledKey(requestKey); });
        return () => { active = false; };
    }, [requestKey]);

    async function resendVerification() {
        if (!user) return;
        setResending(true);
        try {
            await api.post("/auth/resend-verification", { email: user.email });
            toast.success({ title: t.resent });
        } catch (error) {
            toast.error({ title: t.verifyTitle, description: describeError(error) });
        } finally {
            setResending(false);
        }
    }

    function setText(key: TextFieldKey, value: string) {
        setValues((current) => ({ ...current, [key]: value }));
        setErrors((current) => (current[key] ? { ...current, [key]: undefined } : current));
    }

    function setHours(hours: WeekSchedule) {
        setValues((current) => ({ ...current, hours }));
        setHoursTouched(true);
        setHoursErrorDay(undefined);
        setErrors((current) => (current.openingHours ? { ...current, openingHours: undefined } : current));
    }

    async function detectLocation() {
        if (typeof navigator === "undefined" || !navigator.geolocation) {
            setLocateStatus({ kind: "error", text: pick(locale, "Your browser can't share your location. Please type the address.", "Votre navigateur ne peut pas partager votre position. Saisissez l’adresse.", "متصفحك لا يدعم تحديد الموقع. يرجى كتابة العنوان.") });
            return;
        }
        setLocating(true);
        setLocateStatus(null);
        try {
            const position = await new Promise<GeolocationPosition>((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
            });
            const latitude = position.coords.latitude;
            const longitude = position.coords.longitude;
            setValues((current) => ({ ...current, latitude, longitude }));
            const controller = new AbortController();
            const timer = window.setTimeout(() => controller.abort(), 8000);
            const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&lat=${position.coords.latitude}&lon=${position.coords.longitude}&accept-language=${locale}`;
            const response = await fetch(url, { signal: controller.signal }).finally(() => window.clearTimeout(timer));
            if (!response.ok) throw new Error("reverse-geocoding-failed");
            const data = (await response.json()) as { address?: GeoAddress };
            const found = data.address ? addressFromGeo(data.address) : { address: "", city: "", district: "" };
            if (!found.address && !found.city) throw new Error("no-address");
            setValues((current) => ({
                ...current,
                address: found.address || current.address,
                city: found.city || current.city,
                district: found.district || current.district,
                latitude,
                longitude,
            }));
            setErrors((current) => ({ ...current, address: undefined, city: undefined, district: undefined }));
            setLocateStatus({ kind: "ok", text: pick(locale, "Address filled in. Please check it and fix anything that's off.", "Adresse remplie. Vérifiez-la et corrigez si besoin.", "تم ملء العنوان. تحقق منه وصحح ما يلزم.") });
        } catch (error) {
            const denied = typeof error === "object" && error !== null && "code" in error && (error as { code: number }).code === 1;
            setLocateStatus({
                kind: "error",
                text: denied
                    ? pick(locale, "Location access was blocked. Allow it in your browser, or type the address.", "L’accès à la position est bloqué. Autorisez-le dans votre navigateur ou saisissez l’adresse.", "تم حظر الوصول إلى الموقع. اسمح به في المتصفح أو اكتب العنوان.")
                    : pick(locale, "We couldn't find your address. Please type it.", "Impossible de trouver votre adresse. Saisissez-la.", "تعذر العثور على عنوانك. يرجى كتابته."),
            });
        } finally {
            setLocating(false);
        }
    }

    function goTo(next: number) {
        setDirection(next >= step ? "forward" : "back");
        setStep(next);
        setFieldError(null);
        if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function checkStep(index: number): boolean {
        const { errors: found, hoursDay } = validate(values, t);
        const stepErrors: FormErrors = {};
        for (const key of STEP_FIELDS[index]) if (found[key]) stepErrors[key] = found[key];
        setErrors(stepErrors);
        setHoursErrorDay(index === LAST_STEP ? hoursDay : undefined);
        const firstInvalid = STEP_FIELDS[index].find((key) => stepErrors[key]);
        if (firstInvalid) {
            document.getElementById(fieldIds[firstInvalid])?.focus();
            return false;
        }
        return true;
    }

    async function onSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setFieldError(null);
        if (!checkStep(step)) return;
        if (step < LAST_STEP) {
            goTo(step + 1);
            return;
        }

        setSubmitting(true);
        try {
            const payload = {
                name: values.name.trim(),
                businessType: values.businessType,
                address: values.address.trim(),
                city: values.city.trim(),
                district: values.district.trim() || null,
                phone: values.phone.trim(),
                openingHours: serializeWeek(values.hours),
                pickupInstructions: merchant?.pickupInstructions ?? null,
                latitude: values.latitude,
                longitude: values.longitude,
            };
            const saved = merchant
                ? await api.put<MerchantRecord>("/merchants/me", payload)
                : await api.post<MerchantRecord>("/merchants/apply", payload);
            setMerchant(saved);
            if (merchant) setEditingShopInfo(false);
            setFieldError(null);
            toast.success({ title: t.sentTitle, description: t.sentBody });
        } catch (error) {
            const detail = describeError(error, { 403: t.verifyBody, 409: t.loadError });
            setFieldError(detail);
            toast.error({ title: t.formTitle, description: detail });
        } finally {
            setSubmitting(false);
        }
    }

    if (state.status === "loading" || (user?.emailVerified && loading)) {
        return <Shell key="loading" locale={locale}><div className={`mw-card mw-card-centered`} aria-busy="true"><div className="mw-skeleton"><span /><span /><span /></div></div></Shell>;
    }

    if (!user) {
        const next = encodeURIComponent(localePath(locale, "/merchant/dashboard"));
        return (
            <Shell key="signed-out" locale={locale}>
                <div className={`mw-card mw-card-centered mw-stack`}>
                    <h1 className="mw-card-title">{t.title}</h1>
                    <p className="mw-card-lead">{t.signInRequired}</p>
                    <div className="mw-actions-row">
                        <LinkButton href={`${localePath(locale, "/login")}?next=${next}`}>{t.signIn}</LinkButton>
                        <LinkButton href={localePath(locale, "/register/merchant")} variant="accent">{t.createAccount}</LinkButton>
                    </div>
                </div>
            </Shell>
        );
    }

    if (!user.emailVerified) {
        return (
            <Shell key="verify" locale={locale}>
                <div className={`mw-card mw-card-centered mw-stack`}>
                    <h1 className="mw-card-title">{t.verifyTitle}</h1>
                    <p className="mw-card-lead">{t.verifyBody}</p>
                    <Alert tone="info">{user.email}</Alert>
                    <div className="mw-actions-row">
                        <Button variant="accent" loading={resending} onClick={() => void resendVerification()}>{resending ? t.resending : t.resend}</Button>
                    </div>
                </div>
            </Shell>
        );
    }

    if (loadError) {
        return (
            <Shell key="error" locale={locale}>
                <div className={`mw-card mw-card-centered mw-stack`}>
                    <Alert tone="error">{loadError || t.loadError}</Alert>
                    <div className="mw-actions-row">
                        <Button variant="ghost" onClick={() => setReloadKey((value) => value + 1)}>{pick(locale, "Try again", "Réessayer", "إعادة المحاولة")}</Button>
                    </div>
                </div>
            </Shell>
        );
    }

    if (merchant && merchant.status === "APPROVED") {
        return <MerchantConsole locale={locale} page="dashboard" shop={{ name: merchant.name, city: merchant.city }} />;
    }

    if (merchant && merchant.status !== "REJECTED" && (merchant.status !== "INFO_REQUIRED" || !editingShopInfo)) {
        const suspended = merchant.status === "SUSPENDED";
        const needsInfo = merchant.status === "INFO_REQUIRED";
        const actionRequired = documentWorkflowStatus === "ACTION_REQUIRED" && !suspended;
        const received = documentWorkflowStatus === "RECEIVED";
        const documentsLoading = documentWorkflowStatus === "LOADING";
        const documentsFailed = documentWorkflowStatus === "ERROR";
        const reviewTitle = documentsLoading ? pick(locale, "Loading your application", "Chargement de votre dossier", "جارٍ تحميل ملفك") : documentsFailed ? pick(locale, "Document requests unavailable", "Demandes de documents indisponibles", "طلبات الوثائق غير متاحة") : actionRequired ? pick(locale, "Documents to submit", "Documents à transmettre", "الوثائق المطلوب إرسالها") : needsInfo ? t.infoRequiredTitle : suspended ? t.suspendedTitle : received ? pick(locale, "Application under review", "Dossier en cours d’examen", "الملف قيد المراجعة") : t.pendingTitle;
        const reviewBody = documentsLoading ? pick(locale, "Fetching your document requests.", "Récupération des demandes de documents.", "جارٍ جلب طلبات الوثائق.") : documentsFailed ? pick(locale, "The document requests could not be loaded. Use the retry control below.", "Les demandes de documents n’ont pas pu être chargées. Utilisez le bouton de réessai ci-dessous.", "تعذر تحميل طلبات الوثائق. استخدم زر إعادة المحاولة أدناه.") : actionRequired ? pick(locale, "The KULHA! team has requested documents to continue reviewing your application.", "L’équipe KULHA! vous a demandé des documents pour poursuivre l’examen de votre dossier.", "طلب فريق KULHA! وثائق إضافية لمواصلة مراجعة ملفك.") : needsInfo ? t.infoRequiredBody : suspended ? t.suspendedBody : received ? pick(locale, "Your shop details have been submitted. The KULHA! team is reviewing your application.", "Les informations de votre commerce ont été transmises. L’équipe KULHA! examine votre dossier.", "تم إرسال معلومات متجرك. يقوم فريق KULHA! بمراجعة ملفك.") : t.pendingBody;
        return (
            <Shell key={needsInfo ? "info-required" : "pending"} locale={locale}>
                <header className={`mw-head mw-rise ${documentStyles.reviewHeader}`}>
                    <div className={documentStyles.reviewHeading}>
                        <p className={documentStyles.reviewEyebrow}>{pick(locale, "PROFESSIONAL SPACE", "ESPACE PROFESSIONNEL", "المساحة المهنية")}</p>
                        <h1 className="mw-title">{reviewTitle}</h1>
                        <p className="mw-lead">{reviewBody}</p>
                        {actionRequired && <p className={documentStyles.mobileStep}>{pick(locale, "Step 2 of 4", "Étape 2 sur 4", "المرحلة 2 من 4")}</p>}
                    </div>
                </header>
                <div className={documentStyles.reviewLayout + " " + (actionRequired ? documentStyles.requestedScreen : documentStyles.clearScreen)}>
                    {actionRequired ? <>
                        <section className={`mw-card mw-rise ${documentStyles.reviewCard}`} aria-label={t.trackerLabel}>
                            <MerchantDocumentCenter locale={locale} embedded onWorkflowStatusChange={setDocumentWorkflowStatus} onTeamMessageChange={setTeamMessage} />
                        </section>
                        <aside className={documentStyles.reviewProgressGrid}>
                            {actionRequired && teamMessage && <MerchantTeamMessageCard message={teamMessage} locale={locale} />}
                            <ShopSummary merchant={merchant} t={t} locale={locale} onEdit={() => setEditingShopInfo(true)} />
                        </aside>
                    </> : <>
                        <section className={documentStyles.reviewProgressGrid} aria-label={t.trackerLabel}>
                            <div className={documentStyles.reviewTracker}>
                                <p className={documentStyles.reviewTrackerLabel}>{pick(locale, "Application progress", "Suivi de votre dossier", "متابعة ملفك")}</p>
                                <Tracker t={t} current={2} />
                            </div>
                            <MerchantDocumentCenter locale={locale} embedded onWorkflowStatusChange={setDocumentWorkflowStatus} />
                        </section>
                        <aside className={documentStyles.reviewProgressGrid}>
                            <ShopSummary merchant={merchant} t={t} locale={locale} onEdit={() => setEditingShopInfo(true)} />
                        </aside>
                    </>}
                </div>
            </Shell>
        );
    }

    const copy = shopSetupCopy[locale];
    const isLast = step === LAST_STEP;
    const stepHeadings = [
        [copy.shopTitle, copy.shopLead],
        [copy.locationTitle, copy.locationLead],
        [copy.hoursTitle, copy.hoursLead],
    ] as const;
    const previewMeta = [copy.types[values.businessType], values.city.trim()].filter(Boolean).join(" · ");
    const previewHours = hoursTouched || isLast ? formatPreviewHours(values.hours, t.daysShort, t.hoursClosed) : null;

    return (
        <div key="form" className={styles.page} dir={locale === "ar" ? "rtl" : "ltr"}>
            <header className={styles.head}>
                <h1>{copy.title}</h1>
                <p>{copy.lead}</p>
            </header>

            <SetupStepper label={copy.stepperLabel} steps={copy.steps} current={step} onGoTo={goTo} />

            <div className={styles.layout}>
                <section className={styles.card} aria-labelledby="merchant-form-title">
                    {(merchant?.status === "REJECTED" || merchant?.status === "INFO_REQUIRED") && (
                        <Alert tone="error" title={merchant.status === "INFO_REQUIRED" ? t.infoRequiredTitle : t.rejectedTitle}>
                            {merchant.status === "INFO_REQUIRED" ? t.infoRequiredBody : t.rejectedBody}{merchant.decisionReason ? ` ${t.reason}: ${merchant.decisionReason}` : ""}
                        </Alert>
                    )}
                    {merchant && <MerchantDocumentCenter locale={locale} embedded />}
                    {fieldError && <Alert tone="error">{fieldError}</Alert>}

                    <form onSubmit={onSubmit} noValidate className={styles.form}>
                        <div key={step} className={`${styles.pane}${direction === "back" ? ` ${styles.paneBack}` : ""}`}>
                            <div className={styles.cardHead}>
                                <h2 id="merchant-form-title">{stepHeadings[step][0]}</h2>
                                <p>{stepHeadings[step][1]}</p>
                            </div>

                            {step === 0 && (
                                <>
                                    <div className={styles.field}>
                                        <label htmlFor={fieldIds.name} className={styles.label}>{copy.shopName}</label>
                                        <input id={fieldIds.name} name="name" className={styles.input} autoComplete="organization" maxLength={120} placeholder={t.namePlaceholder} value={values.name} onChange={(event) => setText("name", event.target.value)} aria-invalid={errors.name ? true : undefined} aria-describedby={describedBy(fieldIds.name, undefined, errors.name)} required />
                                        {errors.name && <p id={`${fieldIds.name}-error`} role="alert" className={styles.error}>{errors.name}</p>}
                                    </div>
                                    <div className={styles.field} role="radiogroup" aria-labelledby="merchant-type-label">
                                        <span id="merchant-type-label" className={styles.label}>{copy.businessType}</span>
                                        <div className={styles.chips}>
                                            {businessTypes.map((type) => (
                                                <button key={type} type="button" role="radio" aria-checked={values.businessType === type} className={styles.chip} onClick={() => setValues((current) => ({ ...current, businessType: type }))}>
                                                    {copy.types[type]}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </>
                            )}

                            {step === 1 && (
                                <>
                                    <div>
                                        <button type="button" className={styles.locate} onClick={() => void detectLocation()} disabled={locating}>
                                            {locating ? (
                                                <span className={styles.spinner} aria-hidden="true" />
                                            ) : (
                                                <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" /><circle cx="12" cy="12" r="7.5" /></svg>
                                            )}
                                            {locating ? pick(locale, "Locating you…", "Localisation en cours…", "جارٍ تحديد موقعك…") : pick(locale, "Use my current location", "Utiliser ma position actuelle", "استخدم موقعي الحالي")}
                                        </button>
                                        {locateStatus && <p role="status" className={`${styles.locateStatus} ${locateStatus.kind === "ok" ? styles.locateOk : styles.locateError}`}>{locateStatus.text}</p>}
                                    </div>
                                    <div className={styles.field}>
                                        <label htmlFor={fieldIds.address} className={styles.label}>{copy.street}</label>
                                        <input id={fieldIds.address} name="address" className={styles.input} autoComplete="street-address" maxLength={255} value={values.address} onChange={(event) => setText("address", event.target.value)} aria-invalid={errors.address ? true : undefined} aria-describedby={describedBy(fieldIds.address, copy.streetHint, errors.address)} required />
                                        {errors.address ? <p id={`${fieldIds.address}-error`} role="alert" className={styles.error}>{errors.address}</p> : <p id={`${fieldIds.address}-hint`} className={styles.hint}>{copy.streetHint}</p>}
                                    </div>
                                    <div className={styles.twoCol}>
                                        <div className={styles.field}>
                                            <label htmlFor={fieldIds.city} className={styles.label}>{copy.city}</label>
                                            <input id={fieldIds.city} name="city" className={styles.input} autoComplete="address-level2" maxLength={80} placeholder={t.cityPlaceholder} value={values.city} onChange={(event) => setText("city", event.target.value)} aria-invalid={errors.city ? true : undefined} aria-describedby={describedBy(fieldIds.city, undefined, errors.city)} required />
                                            {errors.city && <p id={`${fieldIds.city}-error`} role="alert" className={styles.error}>{errors.city}</p>}
                                        </div>
                                        <div className={styles.field}>
                                            <label htmlFor={fieldIds.phone} className={styles.label}>{copy.phone}</label>
                                            <input id={fieldIds.phone} name="phone" type="tel" className={styles.input} autoComplete="tel" inputMode="tel" maxLength={30} placeholder="+212 6 12 34 56 78" value={values.phone} onChange={(event) => setText("phone", event.target.value)} aria-invalid={errors.phone ? true : undefined} aria-describedby={describedBy(fieldIds.phone, copy.phoneHint, errors.phone)} required />
                                            {errors.phone ? <p id={`${fieldIds.phone}-error`} role="alert" className={styles.error}>{errors.phone}</p> : <p id={`${fieldIds.phone}-hint`} className={styles.hint}>{copy.phoneHint}</p>}
                                        </div>
                                    </div>
                                </>
                            )}

                            {step === 2 && (
                                <div className={styles.field}>
                                    <WeekHoursEditor
                                        id={fieldIds.openingHours}
                                        labelId="merchant-form-title"
                                        locale={locale}
                                        value={values.hours}
                                        onChange={setHours}
                                        copy={copy}
                                        daysShort={t.daysShort}
                                        daysLong={t.days}
                                        closedLabel={t.hoursClosed}
                                        errorDay={hoursErrorDay}
                                        describedBy={errors.openingHours ? `${fieldIds.openingHours}-error` : undefined}
                                    />
                                    {errors.openingHours && <p id={`${fieldIds.openingHours}-error`} role="alert" className={styles.error}>{errors.openingHours}</p>}
                                    {!errors.openingHours && previousHours && <p className={styles.hint}>{t.hoursPrevious.replace("{text}", previousHours)}</p>}
                                </div>
                            )}
                        </div>

                        <div className={styles.actions}>
                            {step > 0 && (
                                <button type="button" className={styles.back} onClick={() => goTo(step - 1)}>
                                    <svg className={styles.backIcon} viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>
                                    {copy.back}
                                </button>
                            )}
                            <button type="submit" className={styles.primary} disabled={isLast && submitting} aria-busy={isLast && submitting ? true : undefined}>
                                {isLast ? (submitting ? t.submitting : merchant ? t.update : t.submit) : copy.next}
                            </button>
                        </div>
                    </form>
                </section>

                <CustomerPreview copy={copy} name={values.name} namePlaceholder={t.namePlaceholder} meta={previewMeta} hours={previewHours} />
            </div>
        </div>
    );
}

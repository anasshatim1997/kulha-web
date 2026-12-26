"use client";
import { LandingNav } from "@/components/landing/LandingTop";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { BarChart3, Bell, ClipboardList, FileText, Flag, LayoutDashboard, LogOut, MapPin, QrCode, Search, Store, Tag, Users } from "lucide-react";
import { useSession } from "@/components/session/SessionProvider";
import { Button, LinkButton } from "@/components/ui/Button";
import { isAdminWorkspacePath, isCustomerAccountPath, isMerchantWorkspacePath, localeFromPath, localePath, shouldUseCustomerWorkspace, switchLocalePath } from "@/lib/navigation";
import { siteCopy, type SiteLocale } from "@/lib/i18n/site-copy";
import { Logo } from "./Logo";
import { CartButton } from "@/components/cart/CartButton";
import { CART_ADDED_EVENT, CART_FLY_ATTRIBUTE } from "@/components/cart/fly-to-cart";
import { useReservations } from "@/components/reservations/ReservationsProvider";
import { trackOffersEvent } from "@/lib/analytics/offers-events";
import { bandCopy } from "@/lib/offers/band-copy";
import { pickupPhase } from "@/lib/reservations/pickup-phase";
import { api } from "@/lib/api/client";
import styles from "./SiteHeader.module.css";

const localeOptions: { value: SiteLocale; label: string }[] = [
    { value: "ar", label: "AR" }, { value: "fr", label: "FR" }, { value: "en", label: "EN" },
];

export function SiteHeader() {
    const pathname = usePathname();
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [cartPulse, setCartPulse] = useState(false);
    const cartPulseTimer = useRef<number | null>(null);
    const pulseCart = useCallback(() => {
        setCartPulse(true);
        if (cartPulseTimer.current !== null) window.clearTimeout(cartPulseTimer.current);
        cartPulseTimer.current = window.setTimeout(() => { setCartPulse(false); cartPulseTimer.current = null; }, 1050);
    }, []);
    const [accountMenuPath, setAccountMenuPath] = useState<string | null>(null);
    const accountMenuOpen = accountMenuPath === pathname;
    const { state, signOut } = useSession();
    const { active: activeReservationList, now: reservationsNow } = useReservations();
    const [unreadNotifications, setUnreadNotifications] = useState(0);
    useEffect(() => {
        const onAddToCart = (event: MouseEvent) => {
            const target = event.target;
            if (!(target instanceof Element)) return;
            const control = target.closest("button, [role=button], a");
            if (!control) return;
            // Buttons that fly to the basket announce the add themselves, when the basket lands.
            if (control.closest(`[${CART_FLY_ATTRIBUTE}]`)) return;
            const label = [control.getAttribute("aria-label"), control.getAttribute("title"), control.textContent]
                .filter(Boolean).join(" ").toLocaleLowerCase().replace(/\s+/g, " ");
            if (/ajout|add.{0,10}(cart|basket)|أضف|إضافة/.test(label)) pulseCart();
        };
        document.addEventListener("click", onAddToCart, true);
        window.addEventListener(CART_ADDED_EVENT, pulseCart);
        return () => {
            document.removeEventListener("click", onAddToCart, true);
            window.removeEventListener(CART_ADDED_EVENT, pulseCart);
            if (cartPulseTimer.current !== null) window.clearTimeout(cartPulseTimer.current);
        };
    }, [pulseCart]);
    useEffect(() => {
        if (!accountMenuOpen) return;
        const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setAccountMenuPath(null); };
        window.addEventListener("keydown", closeOnEscape);
        return () => window.removeEventListener("keydown", closeOnEscape);
    }, [accountMenuOpen]);

    const locale = localeFromPath(pathname) as SiteLocale;
    const copy = siteCopy[locale];
    const links = [
        [copy.nav.customers, localePath(locale, "/offers"), "nav-customer-link"],
        [copy.nav.how, localePath(locale, "/how-it-works"), ""],
        [copy.nav.faq, localePath(locale, "/faq"), ""],
        [copy.nav.shops, localePath(locale, "/for-shops"), "nav-shop-link"],
    ] as const;
    const home = localePath(locale, "/");

    useEffect(() => {
        if (state.status !== "authenticated") return;
        let current = true;
        const refreshUnread = () => {
            api.get<{ count: number }>("/notifications/unread-count")
                .then(result => { if (current) setUnreadNotifications(result.count); })
                .catch(() => { if (current) setUnreadNotifications(0); });
        };
        refreshUnread();
        window.addEventListener("kulha:notifications-updated", refreshUnread);
        return () => {
            current = false;
            window.removeEventListener("kulha:notifications-updated", refreshUnread);
        };
    }, [state.status, pathname]);

    useEffect(() => {
        document.documentElement.lang = copy.localeTag;
        document.documentElement.dir = copy.dir;
    }, [copy.dir, copy.localeTag]);

    useEffect(() => {
        if (!open) return;
        const previousOverflow = document.body.style.overflow;
        const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
        window.addEventListener("keydown", onKeyDown);
        document.body.style.overflow = "hidden";
        return () => {
            window.removeEventListener("keydown", onKeyDown);
            document.body.style.overflow = previousOverflow;
        };
    }, [open]);

    const authenticated = state.status === "authenticated";
    const accountHref = state.status === "authenticated" && state.user.roles.some(role => ["MERCHANT", "MERCHANT_OWNER", "MERCHANT_STAFF"].includes(role))
        ? localePath(locale, "/merchant/dashboard")
        : localePath(locale, "/account");
    const isAuthPage = /\/(?:login|admin\/login|register(?:\/merchant)?|forgot-password|reset-password|verify-email)\/?$/.test(pathname);
    const isWorkspace = isMerchantWorkspacePath(pathname);
    const isMerchantApplicationReview = isWorkspace && /\/merchant\/apply\/?$/.test(pathname);
    const isAdminWorkspace = isAdminWorkspacePath(pathname);
    const isMerchant = state.status === "authenticated" && state.user.roles.some(role => ["MERCHANT", "MERCHANT_OWNER", "MERCHANT_STAFF"].includes(role));
    const isMerchantOwner = state.status === "authenticated" && state.user.roles.some(role => ["MERCHANT", "MERCHANT_OWNER"].includes(role));
    const isCustomerMarketplacePath = /^\/(?:(?:en|ar)\/)?(?:offers(?:\/map)?|reservations|notifications|account|cart)(?:\/|$)/.test(pathname);
    const isCustomerWorkspace = !isAuthPage && !isWorkspace && !isAdminWorkspace && (isCustomerMarketplacePath || (state.status === "authenticated" && shouldUseCustomerWorkspace(pathname, state.user.roles)));
    const isHomePath = /^\/(?:fr|en|ar)?\/?$/.test(pathname);

    useEffect(() => {
        if (state.status === "authenticated" && state.user.roles.includes("CUSTOMER") && !state.user.roles.includes("MERCHANT") && !state.user.roles.includes("ADMIN") && isHomePath) {
            router.replace(localePath(locale, "/offers"));
        }
    }, [isHomePath, locale, router, state]);

    // Safety net: if a route change leaves a stale scroll lock on <body> (loader or modal that never
    // released it), clear it once nothing that legitimately needs the lock is on screen.
    useEffect(() => {
        const timer = window.setTimeout(() => {
            if (open) return;
            if (document.body.style.overflow === "hidden" && !document.querySelector('[role="dialog"], [aria-modal="true"], [data-scroll-lock]')) {
                document.body.style.overflow = "";
            }
        }, 1200);
        return () => window.clearTimeout(timer);
    }, [pathname, open]);

    // Sidebar badges and shop identity for the admin / merchant workspaces.
    const [shellInfo, setShellInfo] = useState<{ shopName: string; city: string; toCollect: number; pendingMerchants: number; openCases: number }>({ shopName: "", city: "", toCollect: 0, pendingMerchants: 0, openCases: 0 });
    useEffect(() => {
        if (state.status !== "authenticated") return;
        let current = true;
        if (isAdminWorkspace) {
            Promise.allSettled([
                api.get<{ total: number }>("/admin/merchants?status=PENDING&page=0&size=1"),
                api.get<{ total: number }>("/admin/support-cases?status=OPEN&page=0&size=1"),
            ]).then(([merchants, cases]) => {
                if (!current) return;
                setShellInfo(prev => ({ ...prev, pendingMerchants: merchants.status === "fulfilled" ? merchants.value.total : 0, openCases: cases.status === "fulfilled" ? cases.value.total : 0 }));
            });
        } else if (isWorkspace && isMerchant) {
            api.get<{ shopName?: string; city?: string; toCollectNow?: number }>("/merchants/me/workspace")
                .then(data => { if (current) setShellInfo(prev => ({ ...prev, shopName: data.shopName ?? "", city: data.city ?? "", toCollect: data.toCollectNow ?? 0 })); })
                .catch(() => undefined);
        }
        return () => { current = false; };
    }, [state.status, isAdminWorkspace, isWorkspace, isMerchant, pathname]);

    // The customer header is a floating capsule that follows the page: it lifts (stronger shadow) as soon as the page has scrolled.
    const [scrolled, setScrolled] = useState(false);
    useEffect(() => {
        if (!isCustomerWorkspace) return;
        let frame = 0;
        const update = () => { frame = 0; setScrolled(window.scrollY > 6); };
        const onScroll = () => { if (!frame) frame = window.requestAnimationFrame(update); };
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => {
            window.removeEventListener("scroll", onScroll);
            if (frame) window.cancelAnimationFrame(frame);
        };
    }, [isCustomerWorkspace]);

    // The dark "you are here" pill glides from one tab to the next. Measured, not guessed, so labels in any language and any
    // badge width fit. Until the first measurement the active link paints its own pill, so nothing flashes and nothing needs JS.
    const customerNavRef = useRef<HTMLElement>(null);
    const gliderSeen = useRef(false);
    const [glider, setGlider] = useState<{ x: number; w: number; move: boolean } | null>(null);
    useEffect(() => {
        const nav = customerNavRef.current;
        if (!nav) return;
        let alive = true;
        let frame = 0;
        // Only the first measurement of a visit to a page can slide (from the tab you were on); the re-measures that follow
        // a resize or a late font just settle in place.
        let first = true;
        const measure = () => {
            frame = 0;
            if (!alive) return;
            const active = nav.querySelector<HTMLElement>('[aria-current="page"]');
            if (!active) { gliderSeen.current = false; setGlider(null); return; }
            const x = active.offsetLeft;
            const w = active.offsetWidth;
            const slide = first && gliderSeen.current;
            const settle = !first;
            first = false;
            gliderSeen.current = true;
            // A re-measure keeps whatever mode the glider is in, so it never cuts a slide short.
            setGlider((previous) => {
                const move = settle ? (previous?.move ?? false) : slide;
                return previous && previous.x === x && previous.w === w && previous.move === move ? previous : { x, w, move };
            });
        };
        const schedule = () => { if (alive && !frame) frame = window.requestAnimationFrame(measure); };
        schedule();
        const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
        observer?.observe(nav);
        nav.querySelectorAll("a").forEach((link) => observer?.observe(link));
        void document.fonts?.ready.then(schedule);
        return () => {
            alive = false;
            observer?.disconnect();
            if (frame) window.cancelAnimationFrame(frame);
        };
    }, [pathname, locale, isCustomerWorkspace]);

    if (/\/admin\/login\/?$/.test(pathname) || isAdminWorkspace) return null;

    if (isCustomerWorkspace && !isAuthPage && !isWorkspace) {
        const discoverHref = localePath(locale, "/offers");
        const mapHref = localePath(locale, "/offers/map");
        const reservationsHref = localePath(locale, "/reservations");
        const customerAccountHref = localePath(locale, "/account");
        const notificationsHref = localePath(locale, "/notifications");
        const onNotifications = /^\/(?:(?:en|ar)\/)?notifications(?:\/|$)/.test(pathname);
        const onMap = /^\/(?:(?:en|ar)\/)?offers\/map(?:\/|$)/.test(pathname);
        const onReservations = /^\/(?:(?:en|ar)\/)?reservations(?:\/|$)/.test(pathname);
        const onOffers = /^\/(?:(?:en|ar)\/)?offers(?:\/|$)/.test(pathname) && !onMap;
        const onAccount = isCustomerAccountPath(pathname);
        const profileInitial = state.status === "authenticated"
            ? (state.user.fullName?.trim().slice(0, 1) || state.user.email.slice(0, 1)).toLocaleUpperCase(locale)
            : "?";
        const reservationCount = activeReservationList.length;
        const leadReservation = activeReservationList[0];
        const reservationPhase = leadReservation ? pickupPhase(reservationsNow, leadReservation.instants) : undefined;
        // Quiet by default; the badge only changes tone when pickup is open or about to close. No pulsing.
        const reservationTone = reservationPhase === "closing" ? "urgent" : reservationPhase === "open" ? "open" : "idle";
        const labels = {
            map: locale === "ar" ? "الخريطة" : locale === "en" ? "Map" : "Carte",
            reservations: locale === "ar" ? "حجوزاتي" : locale === "en" ? "My reservations" : "Mes réservations",
            profile: locale === "ar" ? "ملفي" : locale === "en" ? "Profile" : "Mon profil",
            notifications: locale === "ar" ? "الإشعارات" : locale === "en" ? "Notifications" : "Notifications",
            cartAdded: locale === "ar" ? "تمت الإضافة" : locale === "en" ? "Added!" : "Ajouté !",
        };
        const switchLanguage = (value: SiteLocale) => {
            window.dispatchEvent(new Event("kulha:navigation-start"));
            router.push(switchLocalePath(pathname, value));
        };
        return (
            <>
                <header className={`${styles.customerHeader} site-header site-header-customer`} dir={copy.dir} data-scrolled={scrolled ? "true" : "false"}>
                    <div className="nav-shell">
                        <Link href={discoverHref} aria-label="Kulha! — discover baskets" className="brand-link"><Logo /></Link>
                        <nav
                            ref={customerNavRef}
                            className={`workspace-nav customer-workspace-nav ${styles.customerNav}`}
                            data-glider={glider ? (glider.move ? "move" : "ready") : "off"}
                            style={glider ? ({ "--glide-x": `${glider.x}px`, "--glide-w": `${glider.w}px` } as CSSProperties) : undefined}
                            aria-label={locale === "ar" ? "مساحة الزبون" : locale === "en" ? "Customer navigation" : "Navigation client"}
                        >
                            <span className={styles.glider} aria-hidden="true" />
                            <Link href={discoverHref} aria-current={onOffers ? "page" : undefined} className="customer-nav-link">
                                <span className="customer-nav-icon" aria-hidden="true"><Search size={18} strokeWidth={2.1} /></span>
                                <span>{copy.nav.discover}</span>
                            </Link>
                            <Link href={mapHref} aria-current={onMap ? "page" : undefined} className="customer-nav-link">
                                <span className="customer-nav-icon" aria-hidden="true"><MapPin size={18} strokeWidth={2.1} /></span>
                                <span>{labels.map}</span>
                            </Link>
                            <Link
                                href={reservationsHref}
                                aria-current={onReservations ? "page" : undefined}
                                className="customer-nav-link"
                                onClick={reservationCount > 0 ? () => trackOffersEvent("header_reservations_click", { count: reservationCount, phase: reservationPhase, locale }) : undefined}
                            >
                                <span className={`customer-nav-icon ${styles.navIcon}`} aria-hidden="true">
                                    <ClipboardList size={18} strokeWidth={2.1} />
                                    {reservationCount > 0 && <span className={styles.navBadge} data-tone={reservationTone}>{reservationCount > 9 ? "9+" : reservationCount}</span>}
                                </span>
                                <span>{labels.reservations}{reservationCount > 0 && <span className="sr-only">, {bandCopy(locale).headerUpcoming(reservationCount)}</span>}</span>
                            </Link>
                        </nav>
                        <div className="workspace-actions customer-workspace-actions">
                            <div className={styles.cartFeedback} data-pulse={cartPulse ? "true" : "false"} aria-live="polite">
                                <CartButton locale={locale} />
                                {cartPulse && <span className={styles.cartAddedToast} role="status">{labels.cartAdded}</span>}
                            </div>
                            <label className="language-select-label customer-language-control">
                                <span className="sr-only">{copy.nav.language}</span>
                                <select aria-label={copy.nav.language} value={locale} onChange={(event) => switchLanguage(event.target.value as SiteLocale)}>
                                    {localeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                                </select>
                            </label>
                            <Link href={notificationsHref} aria-label={labels.notifications} title={labels.notifications} aria-current={onNotifications ? "page" : undefined} className="customer-notification-link">
                                <Bell size={19} strokeWidth={2.1} />
                                {state.status === "authenticated" && unreadNotifications > 0 && <span className="customer-notification-count">{unreadNotifications > 9 ? "9+" : unreadNotifications}</span>}
                            </Link>
                            <Link href={customerAccountHref} aria-label={labels.profile} title={labels.profile}
                                  aria-current={onAccount ? "page" : undefined}
                                  className="customer-profile-link">
                                <span className="customer-profile-avatar" aria-hidden="true">{profileInitial}</span>
                                <span className="customer-profile-copy">
                                    <strong>{state.status === "authenticated" ? (state.user.fullName?.trim() || labels.profile) : labels.profile}</strong>
                                    <small>{labels.profile}</small>
                                </span>
                            </Link>
                        </div>
                    </div>
                </header>

            </>
        );
    }

    if (isAdminWorkspace || isWorkspace) {
        const l = (ar: string, en: string, fr: string) => (locale === "ar" ? ar : locale === "en" ? en : fr);
        const user = state.status === "authenticated" ? state.user : null;
        const displayName = user ? (user.fullName?.trim() || user.email) : "";
        const initial = displayName ? displayName.slice(0, 1).toLocaleUpperCase(locale) : "?";
        const roles = user?.roles ?? [];
        const roleLabel = roles.includes("SUPER_ADMIN") ? l("مشرف عام", "Super admin", "Super admin")
            : roles.includes("MODERATOR") ? l("مشرف", "Moderator", "Modérateur")
                : roles.includes("SUPPORT") ? l("الدعم", "Support", "Support")
                    : l("مدير", "Admin", "Administrateur");
        type WsLink = readonly [string, string, boolean, typeof Store, number];
        const adminLinks: WsLink[] = [
            [l("مراقبة العروض", "Offers", "Offres"), localePath(locale, "/admin/offer-moderation"), /\/admin\/offer-moderation(?:\/|$)/.test(pathname), Tag, 0],
            [l("مراجعة المتاجر", "Merchants", "Commerces"), localePath(locale, "/admin/merchant-review"), /\/admin\/merchant-review(?:\/|$)/.test(pathname), Store, shellInfo.pendingMerchants],
            [l("حالات الدعم", "Support", "Support"), localePath(locale, "/admin/support-cases"), /\/admin\/support-cases(?:\/|$)/.test(pathname), Flag, shellInfo.openCases],
            [l("سجل التدقيق", "Audit log", "Journal d’audit"), localePath(locale, "/admin/audit-log"), /\/admin\/audit-log(?:\/|$)/.test(pathname), FileText, 0],
        ];
        const merchantLinks: WsLink[] = [
            [l("لوحة المتجر", "Dashboard", "Tableau de bord"), localePath(locale, "/merchant/dashboard"), /\/merchant\/(dashboard|apply)\/?$/.test(pathname), LayoutDashboard, 0],
            [l("الطلبات", "Orders", "Commandes"), localePath(locale, "/merchant/orders"), /\/merchant\/orders(?:\/|$)/.test(pathname), ClipboardList, shellInfo.toCollect],
            [l("عروضي", "Offers", "Offres"), localePath(locale, "/merchant/offers"), /\/merchant\/offers/.test(pathname), Tag, 0],
            [l("مسح الاستلام", "Pickup", "Retrait"), localePath(locale, "/merchant/reservations/scan"), /\/merchant\/reservations\/scan/.test(pathname), QrCode, 0],
            ...(isMerchantOwner ? [
                [l("الفريق", "Staff", "Équipe"), localePath(locale, "/merchant/staff"), /\/merchant\/staff(?:\/|$)/.test(pathname), Users, 0] as WsLink,
                [l("المبيعات", "Sales", "Ventes"), localePath(locale, "/merchant/sales"), /\/merchant\/sales(?:\/|$)/.test(pathname), BarChart3, 0] as WsLink,
            ] : []),
        ];
        const links: WsLink[] = isAdminWorkspace ? adminLinks : merchantLinks;
        const switchLanguage = (value: SiteLocale) => {
            window.dispatchEvent(new Event("kulha:navigation-start"));
            router.push(switchLocalePath(pathname, value));
        };
        const notificationsHref = localePath(locale, "/notifications");
        return (
            <>
                {!isMerchantApplicationReview && <aside className={`ws-sidebar ${isAdminWorkspace ? "ws-sidebar-admin" : "ws-sidebar-merchant"}`} dir={copy.dir}>
                    <Link href={isAdminWorkspace ? localePath(locale, "/admin/merchant-review") : localePath(locale, "/merchant/dashboard")} aria-label="Kulha!" className="ws-brand">
                        <span className="ws-brand-word">KULHA<span>!</span></span>
                        <small>{isAdminWorkspace ? "ADMIN" : "SHOP SPACE"}</small>
                    </Link>
                    {isWorkspace && isMerchant && shellInfo.shopName && (
                        <div className="ws-shop-card">
                            <span className="ws-shop-avatar" aria-hidden="true">{shellInfo.shopName.slice(0, 1).toLocaleUpperCase(locale)}</span>
                            <span className="ws-shop-text"><strong>{shellInfo.shopName}</strong>{shellInfo.city && <small>{shellInfo.city}</small>}</span>
                        </div>
                    )}
                    {(isAdminWorkspace || isMerchant) && (
                        <nav className="ws-nav" aria-label={isAdminWorkspace ? l("مساحة الإدارة", "Admin navigation", "Navigation administration") : l("مساحة المتجر", "Shop workspace", "Espace commerçant")}>
                            {links.map(([label, href, active, Icon, count]) => (
                                <Link key={href} href={href} aria-current={active ? "page" : undefined} className="ws-nav-link">
                                    <Icon size={18} strokeWidth={1.9} aria-hidden="true" />
                                    <span className="ws-nav-label">{label}</span>
                                    {count > 0 && <span className="ws-badge" aria-label={String(count)}>{count > 99 ? "99+" : count}</span>}
                                </Link>
                            ))}
                        </nav>
                    )}
                    <div className="ws-sidebar-foot">
                        {isWorkspace && isMerchant && (
                            <p className="ws-note"><strong>{l("متجر معتمد", "Approved shop", "Commerce approuvé")}</strong>{l("يمكنك نشر العروض واستقبال الحجوزات.", "You can publish offers and receive reservations.", "Vous pouvez publier des offres et recevoir des réservations.")}</p>
                        )}
                    </div>
                </aside>}
                {(isAdminWorkspace || isWorkspace) && (
                    <div className={`ws-topbar${isMerchantApplicationReview ? " ws-topbar-application" : ""}`} dir={copy.dir}>
                        {isMerchantApplicationReview && <Link href={localePath(locale, "/")} aria-label="Kulha!" className="ws-top-brand"><Logo /></Link>}
                        {!isAdminWorkspace && <Link href={notificationsHref} className="ws-bell" aria-label={l("الإشعارات", "Notifications", "Notifications")} title={l("الإشعارات", "Notifications", "Notifications")}>
                            <Bell size={18} strokeWidth={2} />
                            {unreadNotifications > 0 && <span className="ws-bell-count">{unreadNotifications > 9 ? "9+" : unreadNotifications}</span>}
                        </Link>}
                        <div className="ws-top-user"><span className="ws-avatar" aria-hidden="true">{initial}</span><span className="ws-top-identity"><strong className="ws-top-display-name">{displayName}</strong><small>{isAdminWorkspace ? roleLabel : shellInfo.shopName || l("مساحة المتجر", "Merchant", "Espace commerçant")}</small></span></div>
                        <label className="ws-top-lang"><span className="sr-only">{copy.nav.language}</span><select aria-label={copy.nav.language} value={locale} onChange={(event) => switchLanguage(event.target.value as SiteLocale)}>{localeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
                        {authenticated && isMerchantApplicationReview && <div className="ws-account-menu-wrap">
                            <button type="button" className="ws-account-trigger" aria-haspopup="menu" aria-expanded={accountMenuOpen} onClick={() => setAccountMenuPath(accountMenuOpen ? null : pathname)}>
                                <span>{l("حسابي", "My account", "Mon compte")}</span><span aria-hidden="true">⌄</span>
                            </button>
                            {accountMenuOpen && <div className="ws-account-menu" role="menu">
                                <Link href={accountHref} role="menuitem" onClick={() => setAccountMenuPath(null)}>{l("حسابي", "My account", "Mon compte")}</Link>
                                <button type="button" role="menuitem" onClick={() => { setAccountMenuPath(null); void signOut(); }}><LogOut size={15} aria-hidden="true" />{copy.nav.signOut}</button>
                            </div>}
                        </div>}
                        {authenticated && !isMerchantApplicationReview && <button type="button" className="ws-top-signout" onClick={() => void signOut()}><LogOut size={16} strokeWidth={1.9} aria-hidden="true" />{copy.nav.signOut}</button>}
                    </div>
                )}
            </>
        );
    }

    if (isCustomerWorkspace) {
        const discoverLabel = locale === "ar" ? "اكتشف" : locale === "en" ? "Discover" : "Découvrir";
        const profileLabel = locale === "ar" ? "ملفي الشخصي" : locale === "en" ? "My profile" : "Mon profil";
        return (
            <header className={`${styles.customerHeader} site-header site-header-customer`} dir={copy.dir}>
                <div className="nav-shell">
                    <Link href={home} aria-label="Kulha!" className="brand-link"><Logo /></Link>
                    <nav className="desktop-nav" aria-label={locale === "ar" ? "تنقل العملاء" : locale === "en" ? "Customer navigation" : "Navigation client"}>
                        <Link href={localePath(locale, "/offers")}>{discoverLabel}</Link>
                    </nav>
                    <div className="nav-actions">
                        <label className="language-select-label">
                            <span className="sr-only">{copy.nav.language}</span>
                            <select aria-label={copy.nav.language} value={locale} onChange={(event) => { window.dispatchEvent(new Event("kulha:navigation-start")); router.push(switchLocalePath(pathname, event.target.value as SiteLocale)); }}>
                                {localeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                            </select>
                        </label>
                        <LinkButton href={localePath(locale, "/account")} variant="ghost" className="nav-login">{profileLabel}</LinkButton>
                    </div>
                </div>
            </header>
        );
    }

    if (isHomePath) return null;
    if (isAuthPage && !pathname.includes("/admin/")) return null;

    if (!isAuthPage) return <LandingNav locale={locale} spacer />;

    return (
        <header className={`site-header${isAuthPage ? " site-header-auth" : ""}`} dir={copy.dir}>
            <div className="nav-shell">
                <Link href={home} aria-label="Kulha!" className="brand-link"><Logo /></Link>
                <nav className="desktop-nav" aria-label={locale === "ar" ? "التنقل الرئيسي" : "Main navigation"}>
                    {links.map(([label, href, className]) => <Link key={href} href={href} className={className}>{label}</Link>)}
                </nav>
                <div className="nav-actions">
                    <label className="language-select-label">
                        <span className="sr-only">{copy.nav.language}</span>
                        <select aria-label={copy.nav.language} value={locale} onChange={(event) => { window.dispatchEvent(new Event("kulha:navigation-start")); router.push(switchLocalePath(pathname, event.target.value as SiteLocale)); }}>
                            {localeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                        </select>
                    </label>
                    {authenticated ? <>
                        <LinkButton href={accountHref} variant="ghost" className="nav-login">{copy.nav.account}</LinkButton>
                        <Button variant="primary" onClick={() => void signOut()} className="nav-cta">{copy.nav.signOut}</Button>
                    </> : <>
                        <LinkButton href={localePath(locale, "/login")} variant="ghost" className="nav-login">{copy.nav.login}</LinkButton>
                        <LinkButton href={localePath(locale, "/register")} variant="accent" className="nav-cta">{copy.nav.signup}</LinkButton>
                    </>}
                </div>
                <button className="menu-toggle" type="button" aria-label={open ? copy.nav.closeMenu : copy.nav.openMenu} aria-controls="kulha-mobile-navigation" aria-expanded={open} onClick={() => setOpen(!open)}>
                    <span /><span />
                </button>
            </div>
            {open && <div className="mobile-drawer" id="kulha-mobile-navigation" dir={copy.dir}>
                <nav aria-label={locale === "ar" ? "التنقل" : "Navigation"}>
                    {links.map(([label, href, className]) => <Link key={href} href={href} className={className} onClick={() => setOpen(false)}>{label}<span aria-hidden="true">↗</span></Link>)}
                </nav>
                <div className="mobile-drawer-actions">
                    {authenticated ? <>
                        <LinkButton href={accountHref} variant="ghost" className="drawer-login" onClick={() => setOpen(false)}>{copy.nav.account}</LinkButton>
                        <Button variant="primary" onClick={() => { setOpen(false); void signOut(); }} className="drawer-cta">{copy.nav.signOut}</Button>
                    </> : <>
                        <LinkButton href={localePath(locale, "/login")} variant="ghost" className="drawer-login" onClick={() => setOpen(false)}>{copy.nav.login}</LinkButton>
                        <LinkButton href={localePath(locale, "/register")} variant="accent" className="drawer-cta" onClick={() => setOpen(false)}>{copy.nav.signup}</LinkButton>
                    </>}
                </div>
                <div className="mobile-language-switch" aria-label={copy.nav.language}>
                    {localeOptions.map((option) => (
                        <button key={option.value} type="button" aria-pressed={locale === option.value} className={locale === option.value ? "is-active" : ""} onClick={() => { setOpen(false); window.dispatchEvent(new Event("kulha:navigation-start")); router.push(switchLocalePath(pathname, option.value)); }}>
                            {option.label}
                        </button>
                    ))}
                </div>
            </div>}
        </header>
    );
}
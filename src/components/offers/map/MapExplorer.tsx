"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSession } from "@/components/session/SessionProvider";
import type { SiteLocale } from "@/lib/i18n/site-copy";
import { buildGoogleMapsDirectionsUrl } from "@/lib/maps/google-directions";
import { groupOffersIntoMapStores, groupOffersWithoutCoordinates, type OfferMapStore, type OfferMapStoreCandidate } from "@/lib/offers/map-ranking";
import { merchantInitials } from "@/lib/offers/merchant-initials";
import { localizedOfferPath } from "@/lib/offers/paths";
import type { OfferSearch, PublicOffer, PublicOfferDetail } from "@/lib/offers/public-api";
import { CityMap, onMap, type Pin, type Point } from "./CityMap";
import { MORE, Photo, pickupStatus, ShopCard, TripCard } from "./ShopCard";
import s from "./map.module.css";

const COPY = {
  fr: { title: "Trouvez un panier près de vous", back: "Retour", search: "Chercher un commerce ou un panier", me: "Utiliser ma position", located: "Position trouvée ✓", sort: "Trier par", near: "Le plus proche", price: "Le moins cher", soon: "Finit bientôt", all: "Toutes les villes", view: "Voir les paniers", from: "dès", left: "restants", go: "Itinéraire", none: "Aucun panier trouvé.", reset: "Tout afficher", failed: "Impossible de charger les paniers. Actualisez la page.", denied: "Position introuvable. Autorisez la localisation dans le navigateur.", noPin: "Pas encore sur la carte", walking: "À pied", driving: "En voiture", loading: "Calcul du trajet…", error: "Trajet indisponible.", nolocation: "Autorisez la localisation pour voir le trajet.", you: "Vous", retry: "Réessayer", basket: "Voir le panier", google: "Ouvrir dans Google Maps" },
  en: { title: "Find a basket near you", back: "Back", search: "Search a shop or basket", me: "Use my location", located: "Location found ✓", sort: "Sort by", near: "Nearest", price: "Cheapest", soon: "Ending soon", all: "All cities", view: "See baskets", from: "from", left: "left", go: "Directions", none: "No baskets found.", reset: "Show everything", failed: "Couldn’t load baskets. Refresh the page.", denied: "Couldn’t find you. Allow location in your browser.", noPin: "Not on the map yet", walking: "Walk", driving: "Drive", loading: "Finding the route…", error: "No route available.", nolocation: "Allow location to see the route.", you: "You", retry: "Try again", basket: "Back to basket", google: "Open in Google Maps" },
  ar: { title: "اعثر على سلة بالقرب منك", back: "رجوع", search: "ابحث عن متجر أو سلة", me: "استعمل موقعي", located: "تم تحديد موقعك ✓", sort: "ترتيب حسب", near: "الأقرب", price: "الأرخص", soon: "ينتهي قريباً", all: "كل المدن", view: "عرض السلال", from: "ابتداءً من", left: "متبقية", go: "الاتجاهات", none: "لا توجد سلال.", reset: "عرض الكل", failed: "تعذر تحميل السلال. أعد تحميل الصفحة.", denied: "تعذر تحديد موقعك. اسمح بذلك في المتصفح.", noPin: "ليس على الخريطة بعد", walking: "مشياً", driving: "بالسيارة", loading: "جارٍ حساب الطريق…", error: "تعذر حساب الطريق.", nolocation: "اسمح بتحديد الموقع لعرض الطريق.", you: "أنت", retry: "أعد المحاولة", basket: "العودة إلى السلة", google: "فتح في خرائط Google" },
};

type Sort = "near" | "price" | "soon";
type Mode = "walking" | "driving";
type Route = { key: string; mode: Mode; status: "loading" | "ready" | "error" | "nolocation"; line?: [number, number][]; meters?: number; seconds?: number };
type Props = { locale: SiteLocale; values: OfferSearch; initialOffers: PublicOffer[]; focusOffer?: PublicOfferDetail | null; backHref: string; initialLoadFailed?: boolean };

function km(a: Point, b: Point) {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.latitude - a.latitude) * rad) / 2) ** 2 + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(((b.longitude - a.longitude) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export function MapExplorer({ locale, values, initialOffers, focusOffer, backHref, initialLoadFailed }: Props) {
  const t = COPY[locale];
  const more = MORE[locale];
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("");
  const [sort, setSort] = useState<Sort>("soon");
  const [openNow, setOpenNow] = useState(false);
  const [user, setUser] = useState<Point | null>(null);
  const [denied, setDenied] = useState(false);
  const [route, setRoute] = useState<Route | null>(null);
  const request = useRef(0);
  const [recenter, setRecenter] = useState(0);
  const { state } = useSession();
  const me = state.status === "authenticated" ? state.user : null;
  const initial = (me?.fullName?.trim() || me?.email || "").slice(0, 1).toLocaleUpperCase(locale);
  const [now, setNow] = useState(0);
  const [selected, setSelected] = useState<string | null>(() =>
    focusOffer ? groupOffersIntoMapStores(initialOffers).find((shop) => shop.offers.some((o) => o.id === focusOffer.id))?.key ?? null : null);

  // `now` stays 0 for the server render and first paint, then follows the clock. Both updates come from timers.
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 60000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);

  const money = useMemo(() => {
    const format = new Intl.NumberFormat(locale === "en" ? "en-GB" : locale === "ar" ? "ar-MA" : "fr-FR", { minimumFractionDigits: 2 });
    return (minor: number) => `${format.format(minor / 100)} ${locale === "ar" ? "درهم" : "DH"}`;
  }, [locale]);
  const cities = useMemo(() => [...new Set(initialOffers.map((o) => o.merchant.city))].sort(), [initialOffers]);

  const shops = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    const list = initialOffers.filter((o) => (!city || o.merchant.city === city) && (!openNow || pickupStatus(o, now, locale)?.open) && `${o.title} ${o.merchant.name} ${o.merchant.district ?? ""}`.toLocaleLowerCase().includes(needle));
    // Without this annotation TypeScript merges both groups into OfferMapStoreCandidate and loses latitude/longitude.
    const stores: (OfferMapStore | OfferMapStoreCandidate)[] = [...groupOffersIntoMapStores(list), ...groupOffersWithoutCoordinates(list)];
    return stores.map((shop) => {
      const point: Point | null = "latitude" in shop ? { latitude: shop.latitude, longitude: shop.longitude } : null;
      return {
        ...shop, point,
        cheapest: Math.min(...shop.offers.map((o) => o.priceMinor)),
        ends: Math.min(...shop.offers.map((o) => Date.parse(o.pickupEnd) || Number.MAX_SAFE_INTEGER)),
        away: user && point ? km(user, point) : null,
      };
    }).sort((a, b) => sort === "price" ? a.cheapest - b.cheapest : sort === "near" ? (a.away ?? 1e9) - (b.away ?? 1e9) : a.ends - b.ends);
  }, [initialOffers, query, city, sort, user, openNow, now, locale]);

  const pins = useMemo<Pin[]>(() => shops.flatMap((shop) => shop.point && onMap(shop.point) ? [{
    ...shop.point, key: shop.key, name: shop.merchant.name, initials: merchantInitials(shop.merchant.name),
    image: shop.offers.find((o) => o.imageUrl)?.imageUrl, count: shop.offers.length,
    open: shop.offers.some((o) => pickupStatus(o, now, locale)?.open),
  }] : []), [shops, now, locale]);
  const current = shops.find((shop) => shop.key === selected);

  function select(key: string | null) {
    if (key !== selected) { request.current++; setRoute(null); }
    setSelected(key);
  }

  useEffect(() => {
    if (selected) document.getElementById(`shop:${selected}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selected]);

  function findMe() {
    return new Promise<Point | null>((resolve) => {
      if (!navigator.geolocation) return resolve(null);
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => { const point = { latitude: coords.latitude, longitude: coords.longitude }; setUser(point); resolve(point); },
        () => resolve(null),
        { enableHighAccuracy: true, timeout: 10000 },
      );
    });
  }

  async function locate() {
    setDenied(false);
    if (await findMe()) { select(null); setSort("near"); setRecenter((n) => n + 1); } else setDenied(true);
  }

  async function showRoute(key: string, destination: Point, chosen?: Mode) {
    const id = ++request.current;
    setRoute({ key, mode: chosen ?? "walking", status: "loading" });
    const origin = user ?? (await findMe());
    if (id !== request.current) return;
    // Nobody walks 86 km: drive by default beyond 2.5 km.
    const mode = chosen ?? (origin && km(origin, destination) > 2.5 ? "driving" : "walking");
    if (!origin) return setRoute({ key, mode, status: "nolocation" });
    setRoute({ key, mode, status: "loading" });
    try {
      const response = await fetch("/api/bff/map/route", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ origin, destination, mode }) });
      if (!response.ok) throw new Error(`route ${response.status}`);
      const data = await response.json();
      if (id === request.current) setRoute({ key, mode, status: "ready", line: data.coordinates, meters: data.distanceMeters, seconds: data.durationSeconds });
    } catch {
      if (id === request.current) setRoute({ key, mode, status: "error" });
    }
  }

  function reset() { setQuery(""); setCity(""); setOpenNow(false); }

  const serverFiltered = Boolean(values.q || values.category || values.city || values.district || values.maxPriceMinor || values.pickupFrom || values.pickupTo);

  return (
    <div className={current ? `${s.root} ${s.open}` : s.root}>
      <aside className={s.panel}>
        <div className={s.head}>
          <Link className={s.back} href={backHref}>‹ {t.back}</Link>
          <h1>{t.title}</h1>
          <label className={s.search}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.search} aria-label={t.search} />
          </label>
          <button type="button" className={s.locate} onClick={locate}>{user ? t.located : t.me}</button>
          {denied && <small role="alert">{t.denied}</small>}
          <span className={s.label}>{t.sort}</span>
          <div className={s.seg}>
            {(["near", "price", "soon"] as const).map((key) => (
              <button key={key} type="button" aria-pressed={sort === key} onClick={() => { setSort(key); if (key === "near" && !user) locate(); }}>{t[key]}</button>
            ))}
          </div>
          <div className={s.chips}>
            <button type="button" aria-pressed={openNow} onClick={() => setOpenNow(!openNow)}>{more.openNow}</button>
            {cities.length > 1 && ["", ...cities].map((name) => (
              <button key={name} type="button" aria-pressed={city === name} onClick={() => { setCity(name); select(null); }}>{name || t.all}</button>
            ))}
          </div>
          {serverFiltered && <Link className={s.back} href={localizedOfferPath(locale, "/offers/map")}>{t.reset}</Link>}
        </div>

        <ul className={s.list}>
          {shops.map((shop) => {
            const image = shop.offers.find((o) => o.imageUrl)?.imageUrl;
            const status = shop.offers.map((o) => pickupStatus(o, now, locale)).sort((a, b) => Number(b?.open) - Number(a?.open))[0];
            const off = Math.max(0, ...shop.offers.map((o) => o.originalPriceMinor ? Math.round((1 - o.priceMinor / o.originalPriceMinor) * 100) : 0));
            return (
              <li key={shop.key} id={`shop:${shop.key}`}>
                <button type="button" className={s.item} aria-pressed={shop.key === selected} onClick={() => select(shop.key)}>
                  <span className={s.photo}><Photo url={image} name={shop.merchant.name} />{off > 0 && <em>-{off}%</em>}</span>
                  <span className={s.text}>
                    <b><bdi>{shop.merchant.name}</bdi></b>
                    <small>{shop.merchant.district || shop.merchant.city}{shop.away !== null && ` · ≈ ${shop.away.toFixed(1)} km`}</small>
                    {status && <span className={status.open ? `${s.pill} ${s.live}` : s.pill}>{status.text}</span>}
                    <span><small>{t.from} </small><strong>{money(shop.cheapest)}</strong></span>
                    {!(shop.point && onMap(shop.point)) && <small>{t.noPin}</small>}
                  </span>
                  <span className={s.cta}>{t.view} ({shop.offers.length})</span>
                </button>
              </li>
            );
          })}
          {!shops.length && (
            <li className={s.empty} role="status">
              {initialLoadFailed ? t.failed : t.none}
              {!initialLoadFailed && <button type="button" className={s.route} onClick={reset}>{t.reset}</button>}
            </li>
          )}
        </ul>
      </aside>

      <div className={s.map}>
        <CityMap locale={locale} pins={pins} selected={selected} user={user} onSelect={select} initial={initial} you={t.you} recenter={recenter} route={route?.status === "ready" && route.key === selected ? route.line! : null} />
        {current && (route && route.key === current.key && current.point ? (
          <TripCard name={current.merchant.name} mode={route.mode} failed={route.status === "error" || route.status === "nolocation"}
            message={route.status === "ready" ? `${Math.max(1, Math.round(route.seconds! / 60))} min · ${(route.meters! / 1000).toFixed(1)} km` : t[route.status]}
            href={buildGoogleMapsDirectionsUrl(user, current.point)} closeLabel={more.close} labels={t}
            onMode={(mode) => showRoute(current.key, current.point!, mode)} onBack={() => { request.current++; setRoute(null); }} onClose={() => select(null)} />
        ) : (
          <ShopCard key={current.key} name={current.merchant.name} km={current.away} offers={current.offers} point={current.point} now={now} locale={locale} money={money}
            leftLabel={t.left} goLabel={t.go} onClose={() => select(null)} onRoute={() => current.point && showRoute(current.key, current.point)} />
        ))}
      </div>
    </div>
  );
}

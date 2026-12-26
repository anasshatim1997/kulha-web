"use client";

import { useEffect, useRef, useState } from "react";
import type { GeoJSONSource, Map as GLMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { pinElement, type MapProps, type Point } from "./pin";
import s from "./map.module.css";
import { kulhaStyle } from "./style";

export type { Pin, Point } from "./pin";
export const onMap = (point: Point) => Number.isFinite(point.latitude) && Number.isFinite(point.longitude);

export function CityMap({ pins, selected, user, route, locale, initial, you, recenter, onSelect }: MapProps) {
  const box = useRef<HTMLDivElement>(null);
  const select = useRef(onSelect);
  const [ctx, setCtx] = useState<{ gl: typeof import("maplibre-gl"); map: GLMap } | null>(null);
  const [failed, setFailed] = useState(false);
  const ids = pins.map((pin) => pin.key).sort().join();

  useEffect(() => { select.current = onSelect; }, [onSelect]);

  useEffect(() => {
    let dead = false;
    let map: GLMap | null = null;
    (async () => {
      const [gl, style] = await Promise.all([import("maplibre-gl"), kulhaStyle(locale)]);
      gl.setWorkerUrl("/maplibre-gl-worker.mjs");
      if (dead || !box.current) return;
      const next = new gl.Map({
        container: box.current, style, center: [-7.5898, 33.5731], zoom: 12,
        attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false, touchPitch: false,
      });
      map = next;
      next.touchZoomRotate.disableRotation();
      next.addControl(new gl.NavigationControl({ showCompass: false }), "top-right");
      next.addControl(new gl.ScaleControl({ unit: "metric" }), "bottom-right");
      next.on("error", () => { if (!next.getStyle()) setFailed(true); });
      // The OpenStreetMap guideline lets the credit fold into the (i) button after five seconds.
      setTimeout(() => {
        const credit = box.current?.querySelector(".maplibregl-ctrl-attrib");
        credit?.classList.remove("maplibregl-compact-show");
        credit?.removeAttribute("open");
      }, 5000);
      next.once("style.load", () => setCtx({ gl, map: next }));
    })().catch((error) => { console.error(error); if (!dead) setFailed(true); });
    return () => { dead = true; map?.remove(); setCtx(null); };
  }, [locale]);

  useEffect(() => {
    if (!ctx) return;
    const markers: Marker[] = pins.map((pin) => {
      const element = pinElement("button", pin, pin.key === selected);
      element.onclick = () => select.current(pin.key);
      return new ctx.gl.Marker({ element }).setLngLat([pin.longitude, pin.latitude]).addTo(ctx.map);
    });
    if (user) {
      const element = document.createElement("div");
      element.className = s.me;
      if (initial) element.textContent = initial;
      else element.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.600-7 8-7s8 2.600 8 7z"/></svg>';
      const tag = document.createElement("em");
      tag.textContent = you;
      element.append(tag);
      markers.push(new ctx.gl.Marker({ element }).setLngLat([user.longitude, user.latitude]).addTo(ctx.map));
    }
    return () => markers.forEach((marker) => marker.remove());
  }, [ctx, pins, selected, user, initial, you]);

  useEffect(() => {
    if (!ctx || !pins.length) return;
    const bounds = new ctx.gl.LngLatBounds();
    pins.forEach((pin) => bounds.extend([pin.longitude, pin.latitude]));
    ctx.map.fitBounds(bounds, { padding: 80, maxZoom: 15 });
  }, [ctx, ids]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const pin = pins.find((item) => item.key === selected);
    if (!ctx || !pin) return;
    const view = ctx.map.getContainer();
    // Keep the shop clear of the card: beside it on wide screens, above it on phones.
    const offset: [number, number] = view.clientWidth > 700 ? [locale === "ar" ? -180 : 180, 0] : [0, -view.clientHeight * 0.22];
    ctx.map.easeTo({ center: [pin.longitude, pin.latitude], zoom: Math.max(ctx.map.getZoom(), 15), offset });
  }, [ctx, selected]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (ctx && user && recenter) ctx.map.easeTo({ center: [user.longitude, user.latitude], zoom: 14 });
  }, [ctx, recenter]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!ctx) return;
    const source = ctx.map.getSource("route") as GeoJSONSource | undefined;
    source?.setData({ type: "FeatureCollection", features: route ? [{ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: route } }] : [] });
    if (!route) return;
    const bounds = new ctx.gl.LngLatBounds();
    route.forEach((point) => bounds.extend(point));
    const view = ctx.map.getContainer();
    const wide = view.clientWidth > 700;
    const side = wide ? 430 : 40;
    ctx.map.fitBounds(bounds, { padding: { top: 80, bottom: wide ? 70 : Math.round(view.clientHeight * 0.5), left: locale === "ar" ? 60 : side, right: locale === "ar" ? side : 60 }, maxZoom: 16 });
  }, [ctx, route, locale]);

  return (<>
    <div ref={box} className={s.canvas} />
    {failed && <p className={s.notice} role="alert">{locale === "ar" ? "تعذر تحميل الخريطة." : locale === "en" ? "The map couldn’t load." : "La carte n’a pas pu être chargée."}</p>}
  </>);
}

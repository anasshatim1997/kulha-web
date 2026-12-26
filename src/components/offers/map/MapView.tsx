"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as GLMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import s from "./map.module.css";
import { basemap } from "./basemap";

import type { Pin, Point } from "./CityMap";
import { pinElement } from "./pin";

type Props = { pins: Pin[]; selected: string | null; user: Point | null; locale: string; onSelect: (key: string) => void; onFail: () => void };

export function MapView({ pins, selected, user, locale, onSelect, onFail }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const select = useRef(onSelect);
  const [ctx, setCtx] = useState<{ gl: typeof import("maplibre-gl"); map: GLMap } | null>(null);
  const pinKeys = pins.map((pin) => pin.key).sort().join();

  useEffect(() => { select.current = onSelect; }, [onSelect]);

  useEffect(() => {
    let dead = false;
    let map: GLMap | null = null;
    (async () => {
      const gl = await import("maplibre-gl");
      gl.setWorkerUrl("/maplibre-gl-worker.mjs");
      const style = await basemap(gl, locale);
      if (dead || !box.current) return;
      map = new gl.Map({ container: box.current, style, center: [-7.5898, 33.5731], zoom: 11.5, attributionControl: { compact: true } });
      // OSMF guideline: the credit may fold into the (i) button after five seconds.
      setTimeout(() => { const credit = box.current?.querySelector(".maplibregl-ctrl-attrib"); credit?.classList.remove("maplibregl-compact-show"); credit?.removeAttribute("open"); }, 5000);
      map.addControl(new gl.NavigationControl({ showCompass: false }), "top-right");
      setCtx({ gl, map });
    })().catch((error) => { console.error(error); if (!dead) onFail(); });
    return () => { dead = true; map?.remove(); setCtx(null); };
  }, [locale]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!ctx) return;
    const markers: Marker[] = pins.map((pin) => {
      const element = pinElement("button", pin, pin.key === selected);
      element.setAttribute("type", "button");
      element.title = pin.name;
      element.onclick = () => select.current(pin.key);
      return new ctx.gl.Marker({ element }).setLngLat([pin.longitude, pin.latitude]).addTo(ctx.map);
    });
    if (user) {
      const element = document.createElement("div");
      element.className = s.user;
      markers.push(new ctx.gl.Marker({ element }).setLngLat([user.longitude, user.latitude]).addTo(ctx.map));
    }
    return () => markers.forEach((marker) => marker.remove());
  }, [ctx, pins, selected, user]);

  // Frame every visible shop whenever the set of shops changes.
  useEffect(() => {
    if (!ctx || !pins.length) return;
    const bounds = new ctx.gl.LngLatBounds();
    pins.forEach((pin) => bounds.extend([pin.longitude, pin.latitude]));
    ctx.map.fitBounds(bounds, { padding: 70, maxZoom: 14.5, duration: 500 });
  }, [ctx, pinKeys]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!ctx) return;
    const pin = pins.find((item) => item.key === selected);
    // Tilt into the street and keep the avatar above the shop card.
    if (pin) ctx.map.easeTo({ center: [pin.longitude, pin.latitude], zoom: Math.max(ctx.map.getZoom(), 15.5), pitch: 50, offset: [0, -110], duration: 900 });
    else ctx.map.easeTo({ pitch: 0 });
  }, [ctx, selected]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (ctx && user) ctx.map.easeTo({ center: [user.longitude, user.latitude], zoom: 13 });
  }, [ctx, user]);

  return <div ref={box} className={s.canvas} />;
}

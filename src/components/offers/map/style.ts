/* eslint-disable @typescript-eslint/no-explicit-any */
import type { StyleSpecification } from "maplibre-gl";

// Kulha's own map design. Only the raw map data comes from OpenFreeMap (free, no key).
const BASE = "https://tiles.openfreemap.org/styles/liberty";
const C = { land: "#f8f3e6", water: "#a3d5ca", park: "#c9e3a8", sand: "#f5e3ab", block: "#f3ecda", civic: "#f7e9cd", building: "#eadfc2", ink: "#083725", muted: "#5d6f62", tram: "#c0533a" };

// [road classes, fill, edge, width at zoom 12, width at zoom 18, first zoom shown]
const ROADS: [string[], string, string, number, number, number][] = [
  [["minor", "service"], "#ffffff", "#e4d9bb", 0.6, 12, 12],
  [["secondary", "tertiary"], "#ffffff", "#ddcd9d", 2, 18, 9],
  [["primary", "trunk"], "#ffe196", "#e5b648", 3, 23, 7],
  [["motorway"], "#fbbf2d", "#cd9012", 3.5, 27, 5],
];

const oneOf = (...values: string[]) => ["match", ["get", "class"], values, true, false];
const grow = (at12: number, at18: number) => ["interpolate", ["exponential", 1.5], ["zoom"], 12, at12, 18, at18];

export async function kulhaStyle(locale: string): Promise<StyleSpecification> {
  const response = await fetch(BASE);
  if (!response.ok) throw new Error(`Map data request failed (${response.status})`);
  const base = await response.json();
  const used = base.layers.map((item: any) => item.layout?.["text-font"]).filter(Array.isArray);
  const font = (weight: string) => used.find((stack: string[]) => String(stack[0]).includes(weight)) ?? [`Noto Sans ${weight}`];
  // Latin labels: Arabic needs an extra text plugin to render correctly.
  const name = ["coalesce", ["get", `name:${locale === "en" ? "en" : "fr"}`], ["get", "name:latin"], ""];

  const layer = (id: string, type: string, from: string, extra: object) => ({ id, type, source: "openmaptiles", "source-layer": from, ...extra });
  const fill = (id: string, from: string, color: string, extra: object = {}) => layer(id, "fill", from, { paint: { "fill-color": color }, ...extra });
  const line = (id: string, from: string, color: string, width: unknown, extra: { minzoom?: number; filter?: unknown; paint?: object } = {}) =>
    layer(id, "line", from, { ...extra, layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": color, "line-width": width, ...extra.paint } });
  const label = (id: string, from: string, color: string, size: number, weight: string, layout: object = {}, extra: object = {}) =>
    layer(id, "symbol", from, { ...extra, layout: { "text-field": name, "text-font": font(weight), "text-size": size, ...layout }, paint: { "text-color": color, "text-halo-color": C.land, "text-halo-width": 1.6 } });

  const layers = [
    { id: "land", type: "background", paint: { "background-color": C.land } },
    fill("blocks", "landuse", C.block, { filter: oneOf("residential") }),
    fill("civic", "landuse", C.civic, { filter: oneOf("school", "university", "college", "hospital", "commercial", "retail") }),
    fill("green", "landcover", C.park, { filter: oneOf("grass", "wood") }),
    fill("sand", "landcover", C.sand, { filter: oneOf("sand") }),
    fill("park", "park", C.park),
    fill("water", "water", C.water),
    line("river", "waterway", C.water, 1.5),
    fill("building", "building", C.building, { minzoom: 15 }),
    line("path", "transportation", "#d6c9a4", grow(0.5, 3), { minzoom: 15, filter: oneOf("path", "track"), paint: { "line-dasharray": [1, 2] } }),
    ...ROADS.map(([classes, , edge, a, b, minzoom], i) => line(`edge-${i}`, "transportation", edge, grow(a + 1.5, b + 3), { minzoom, filter: oneOf(...classes) })),
    ...ROADS.map(([classes, color, , a, b, minzoom], i) => line(`road-${i}`, "transportation", color, grow(a, b), { minzoom, filter: oneOf(...classes) })),
    line("rail", "transportation", "#c0b495", 1.2, { filter: oneOf("rail"), paint: { "line-dasharray": [3, 3] } }),
    line("tram", "transportation", C.tram, grow(1.5, 4), { minzoom: 11, filter: oneOf("transit") }),
    { id: "route-edge", type: "line", source: "route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#ffffff", "line-width": 11 } },
    { id: "route-line", type: "line", source: "route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#1f6feb", "line-width": 6 } },
    label("road-name", "transportation_name", C.muted, 11, "Regular", { "symbol-placement": "line" }, { minzoom: 13.5 }),
    label("water-name", "water_name", "#2b7665", 13, "Italic"),
    layer("stop", "circle", "poi", { minzoom: 13.5, filter: oneOf("railway"), paint: { "circle-color": "#ffffff", "circle-radius": 4, "circle-stroke-color": C.tram, "circle-stroke-width": 2.5 } }),
    label("stop-name", "poi", C.tram, 11, "Bold", { "text-anchor": "top", "text-offset": [0, 0.7] }, { minzoom: 14.5, filter: oneOf("railway") }),
    label("district", "place", "#86937b", 11, "Bold", { "text-transform": "uppercase", "text-letter-spacing": 0.14 }, { minzoom: 11, filter: oneOf("suburb", "quarter", "neighbourhood") }),
    label("city", "place", C.ink, 19, "Bold", {}, { maxzoom: 13.5, filter: oneOf("city", "town") }),
  ];

  const source = Object.values(base.sources).find((item: any) => item.type === "vector");
  return { version: 8, glyphs: base.glyphs, sources: { openmaptiles: source, route: { type: "geojson", data: { type: "FeatureCollection", features: [] } } }, layers } as unknown as StyleSpecification;
}

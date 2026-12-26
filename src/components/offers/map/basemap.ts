import type { LayerSpecification, StyleSpecification } from "maplibre-gl";

let protocolAdded = false;
const OSM = '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a>';
const ink = "#0b3b2a", cream = "#fdf5e6", road = "#ffffff", edge = "#e6d5ad", green = "#cde3ae", sand = "#f6e3b0";

// Kulha's own colours, painted over the self-hosted tiles in public/maps/morocco.pmtiles.
const KULHA = {
  background: cream, earth: cream, water: "#93cfc0", park_a: green, park_b: "#bcd99c", wood_a: green, wood_b: "#bcd99c", scrub_a: green, scrub_b: green,
  sand, beach: sand, pedestrian: "#f6ead0", industrial: "#f3e9d3", school: "#f7ecd2", hospital: "#fbe6dc", buildings: "#ecdcb8",
  highway: "#fbbf2d", highway_casing_early: "#e3a417", highway_casing_late: "#e3a417", major: road, minor_a: road, minor_b: road, link: road, other: road,
  major_casing_early: edge, major_casing_late: edge, minor_casing: edge, city_label: ink, city_label_halo: cream, subplace_label: "#5d7a5f", subplace_label_halo: cream,
  roads_label_major: ink, roads_label_major_halo: road, roads_label_minor: "#6b7f6f", roads_label_minor_halo: road, ocean_label: "#1f6a5a",
};

export async function basemap(gl: typeof import("maplibre-gl"), locale: string): Promise<StyleSpecification> {
  const origin = window.location.origin;
  const archive = await fetch("/api/maps/morocco", { method: "HEAD", cache: "no-store" }).catch(() => null);
  // No archive: MapView reports failure and the drawn city map takes over.
  if (!archive?.ok) throw new Error("public/maps/morocco.pmtiles is unavailable");
  const [pmtiles, basemaps, versionFile] = await Promise.all([import("pmtiles"), import("@protomaps/basemaps"), fetch("/maps/assets/sprite-version.txt").catch(() => null)]);
  if (!protocolAdded) {
    gl.addProtocol("pmtiles", new pmtiles.Protocol().tile);
    protocolAdded = true;
  }
  const version = versionFile?.ok && (await versionFile.text()).trim() === "v3" ? "v3" : "v4";
  const layers = (basemaps.layers("protomaps", { ...basemaps.namedFlavor("light"), ...KULHA }, { lang: locale }) as LayerSpecification[])
    .filter((layer) => !/pois|shields|oneway|address|boundaries/.test(layer.id));
  const firstLabel = layers.findIndex((layer) => layer.type === "symbol");
  layers.splice(firstLabel < 0 ? layers.length : firstLabel, 0, {
    id: "kulha-3d", type: "fill-extrusion", source: "protomaps", "source-layer": "buildings", minzoom: 14.5,
    paint: { "fill-extrusion-color": "#e8d5ab", "fill-extrusion-height": ["coalesce", ["get", "height"], 9], "fill-extrusion-opacity": 0.85 },
  });
  return {
    version: 8,
    glyphs: `${origin}/maps/assets/fonts/{fontstack}/{range}.pbf`,
    sprite: `${origin}/maps/assets/sprites/${version}/light`,
    sources: { protomaps: { type: "vector", url: `pmtiles://${origin}/api/maps/morocco`, attribution: OSM } },
    layers,
  };
}

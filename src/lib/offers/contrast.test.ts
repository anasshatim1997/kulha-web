import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const headerCss = readFileSync(new URL("../../components/layout/SiteHeader.module.css", import.meta.url), "utf8");
const offersCss = readFileSync(new URL("../../components/offers/OfferListPage.module.css", import.meta.url), "utf8");

function luminance(hex: string): number {
  const rgb = [0, 2, 4].map((offset) => parseInt(hex.slice(offset + 1, offset + 3), 16) / 255);
  const linear = rgb.map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4) as [number, number, number];
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(foreground: string, background: string): number {
  const sorted = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return ((sorted[0] ?? 0) + 0.05) / ((sorted[1] ?? 0) + 0.05);
}

describe("offers and customer header contrast", () => {
  it("keeps all customer navigation and wordmark pairs above WCAG AA", () => {
    for (const [foreground, background] of [
      ["#244c37", "#fffaf1"],
      ["#153b2b", "#fffaf1"],
      ["#fffdf7", "#1c543b"],
      ["#183f2d", "#ffffff"],
      ["#5b7162", "#ffffff"],
    ]) expect(contrast(foreground, background)).toBeGreaterThanOrEqual(4.5);
    expect(headerCss).toContain(".brand-word");
    expect(headerCss).not.toContain("!important");
  });

  it("keeps offers copy, buttons and search placeholders at WCAG AA", () => {
    for (const [foreground, background] of [
      ["#123e2d", "#fcf4e7"],
      ["#50665a", "#fcf4e7"],
      ["#5a7062", "#fffdf8"],
      ["#fcf4e7", "#073324"],
      ["#073324", "#fdbe2e"],
      ["#fdbe2e", "#073324"],
    ]) expect(contrast(foreground, background)).toBeGreaterThanOrEqual(4.5);
    expect(offersCss.replace(/\s+/g, "")).toContain("input::placeholder{color:#5a7062;opacity:1;}");
    expect(offersCss).not.toContain("!important");
  });
});

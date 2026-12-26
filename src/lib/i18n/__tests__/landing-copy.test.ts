import { describe, expect, it } from "vitest";
import { landingCopy } from "../landing-copy";
import { siteCopy, type SiteLocale } from "../site-copy";

const locales = Object.keys(landingCopy) as SiteLocale[];

/** Collects every string in a copy object together with its path, so locales can be compared structurally. */
function flatten(value: unknown, path = ""): Array<[string, string]> {
  if (typeof value === "string") return [[path, value]];
  if (Array.isArray(value)) return value.flatMap((item, i) => flatten(item, `${path}[${i}]`));
  if (value && typeof value === "object") return Object.entries(value).flatMap(([key, item]) => flatten(item, path ? `${path}.${key}` : key));
  return [];
}

describe("landing copy", () => {
  it("covers every site locale", () => {
    expect(locales.sort()).toEqual(Object.keys(siteCopy).sort());
  });

  it("has the same keys and list lengths in every locale", () => {
    const reference = flatten(landingCopy.fr).map(([path]) => path);
    for (const locale of locales) {
      expect(flatten(landingCopy[locale]).map(([path]) => path)).toEqual(reference);
    }
  });

  it("has no empty strings", () => {
    for (const locale of locales) {
      for (const [path, text] of flatten(landingCopy[locale])) {
        expect(text.trim().length, `${locale}:${path}`).toBeGreaterThan(0);
      }
    }
  });

  it("writes Arabic in Arabic script", () => {
    for (const [path, text] of flatten(landingCopy.ar)) {
      if (path.endsWith("kicker") && text.includes("KULHA!")) continue;
      expect(text, path).toMatch(/[؀-ۿ]/);
    }
  });

  it("matches the shapes the landing components index into", () => {
    for (const locale of locales) {
      const site = siteCopy[locale];
      expect(site.how.steps).toHaveLength(3);
      expect(site.shops.items).toHaveLength(3);
      expect(site.benefits.items).toHaveLength(4);
      expect(site.categories.items).toHaveLength(4);
      expect(landingCopy[locale].scene.captions).toHaveLength(3);
      expect(landingCopy[locale].scene.cards).toHaveLength(4);
    }
  });

  it("does not claim figures, ratings or quantities", () => {
    // The page must stay free of invented metrics: no digits in the new copy at all.
    for (const locale of locales) {
      for (const [path, text] of flatten(landingCopy[locale])) {
        expect(text, `${locale}:${path}`).not.toMatch(/\d/);
      }
    }
  });
});

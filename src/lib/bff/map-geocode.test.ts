import { afterEach, describe, expect, it, vi } from "vitest";
import { APP_ORIGIN, jsonResponse, request, stubFetch } from "@/test/helpers";
import { POST as postMapGeocode, geocodeStateForTests, resetGeocodeStateForTests } from "@/app/api/bff/map/geocode/route";

describe("public map geocoding", () => {
  afterEach(() => {
    resetGeocodeStateForTests();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("geocodes one customer-selected public shop address through OpenStreetMap", async () => {
    const fetchMock = stubFetch();
    fetchMock.mockResolvedValueOnce(jsonResponse([{
      lat: "33.5891",
      lon: "-7.6212",
      display_name: "Maarif, Casablanca, Morocco",
      type: "residential",
      addresstype: "road",
    }]));

    const response = await postMapGeocode(request("/api/bff/map/geocode", {
      method: "POST",
      origin: APP_ORIGIN,
      body: { address: "Rue Example", district: "Maarif", city: "Casablanca", locale: "fr" },
    }));
    const payload = await response.json();
    const init = fetchMock.mock.calls[0][1] as RequestInit;

    expect(response.status).toBe(200);
    expect(payload.location).toMatchObject({ latitude: 33.5891, longitude: -7.6212, accuracy: "street" });
    expect(String(fetchMock.mock.calls[0][0])).toContain("countrycodes=ma");
    expect(init.headers).toMatchObject({ "Accept-Language": "fr" });
    expect(String((init.headers as Record<string, string>)["User-Agent"])).toContain("KULHA!");
  });

  it("keeps localized names in separate cache entries", async () => {
    const fetchMock = stubFetch();
    fetchMock
      .mockResolvedValueOnce(jsonResponse([{ lat: "33.5", lon: "-7.6", display_name: "Rue en français" }]))
      .mockResolvedValueOnce(jsonResponse([{ lat: "33.5", lon: "-7.6", display_name: "Street in English" }]));

    const send = (locale: string) => postMapGeocode(request("/api/bff/map/geocode", {
      method: "POST",
      origin: APP_ORIGIN,
      body: { address: "Rue Locale", city: "Casablanca", locale },
    }));
    const french = await send("fr");
    const english = await send("en");

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect((await french.json()).location.displayName).toBe("Rue en français");
    expect((await english.json()).location.displayName).toBe("Street in English");
  });

  it("keeps the cache within its configured entry limit", async () => {
    const fetchMock = stubFetch();
    fetchMock.mockResolvedValue(jsonResponse([{ lat: "33.5", lon: "-7.6", display_name: "Casablanca" }]));

    for (let index = 0; index < 2001; index += 1) {
      const response = await postMapGeocode(request("/api/bff/map/geocode", {
        method: "POST",
        origin: APP_ORIGIN,
        body: { address: `Street ${index}`, city: "Casablanca", locale: "fr" },
      }));
      expect(response.status).toBe(200);
    }

    expect(geocodeStateForTests().cacheEntries).toBe(2000);
  });

  it("sheds requests when both active lookups and the waiting queue are full", async () => {
    const fetchMock = stubFetch();
    let release!: () => void;
    const upstreamGate = new Promise<void>((resolve) => { release = resolve; });
    fetchMock.mockImplementation(async () => {
      await upstreamGate;
      return jsonResponse([{ lat: "33.5", lon: "-7.6", display_name: "Casablanca" }]);
    });

    const requests = Array.from({ length: 23 }, (_, index) => postMapGeocode(request("/api/bff/map/geocode", {
      method: "POST",
      origin: APP_ORIGIN,
      body: { address: `Queue ${index}`, city: "Casablanca", locale: "fr" },
    })));
    const overloaded = await requests[22];
    expect(overloaded.status).toBe(503);
    expect(overloaded.headers.get("retry-after")).toBe("2");
    release();
    const results = await Promise.all(requests.slice(0, 22));
    expect(results.every((result) => result.status === 200)).toBe(true);
    expect(geocodeStateForTests()).toMatchObject({ active: 0, queued: 0 });
  });

  it("allows later requests after an upstream failure", async () => {
    const fetchMock = stubFetch();
    fetchMock.mockRejectedValueOnce(new Error("provider unavailable"))
      .mockResolvedValueOnce(jsonResponse([{ lat: "33.5", lon: "-7.6", display_name: "Casablanca" }]));

    const send = (address: string) => postMapGeocode(request("/api/bff/map/geocode", {
      method: "POST",
      origin: APP_ORIGIN,
      body: { address, city: "Casablanca", locale: "fr" },
    }));
    expect((await send("First street")).status).toBe(503);
    expect((await send("Second street")).status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("rejects cross-origin map geocoding requests", async () => {
    const fetchMock = stubFetch();
    const response = await postMapGeocode(request("/api/bff/map/geocode", {
      method: "POST",
      origin: "https://untrusted.example",
      body: { address: "Rue Example", city: "Casablanca" },
    }));
    expect(response.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

import type {
  LocationSearchResult,
  LocationIQReverseResponse,
  LocationIQSearchItem,
  SelectedPosition,
  StructuredAddress,
} from "../types";
import {
  cleanVietnameseAddress,
  mapLocationIQAddress,
} from "../utils/locationAddress";

export const locationIqApi = {
  hasKey(): boolean {
    const key = import.meta.env.VITE_LOCATIONIQ_API_KEY as string | undefined;
    return Boolean(key && key.trim().length > 5);
  },

  getApiKey(): string {
    const key = import.meta.env.VITE_LOCATIONIQ_API_KEY as string | undefined;
    return key?.trim() ?? "";
  },

  /**
   * Reverse geocode a position using LocationIQ API (Fast OSM + Vietnamese).
   */
  async reverseGeocode(
    position: SelectedPosition,
    signal?: AbortSignal,
  ): Promise<StructuredAddress | null> {
    if (!locationIqApi.hasKey()) {
      return null;
    }

    try {
      const url = new URL("https://us1.locationiq.com/v1/reverse");
      url.searchParams.set("key", locationIqApi.getApiKey());
      url.searchParams.set("lat", String(position.lat));
      url.searchParams.set("lon", String(position.lng));
      url.searchParams.set("format", "json");
      url.searchParams.set("accept-language", "vi");

      const response = await fetch(url.toString(), {
        headers: { Accept: "application/json" },
        signal,
      });

      if (!response.ok) {
        return null;
      }

      const data = (await response.json()) as LocationIQReverseResponse;
      if (data.address) {
        return mapLocationIQAddress(data.address, data.display_name);
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        throw error;
      }
    }

    return null;
  },

  /**
   * Autocomplete search for places using LocationIQ API restricted to Vietnam.
   */
  async search(
    keyword: string,
    options?: { signal?: AbortSignal; limit?: number },
  ): Promise<LocationSearchResult[] | null> {
    if (!locationIqApi.hasKey()) {
      return null;
    }

    const limit = options?.limit ?? 8;

    try {
      const url = new URL("https://api.locationiq.com/v1/autocomplete");
      url.searchParams.set("key", locationIqApi.getApiKey());
      url.searchParams.set("q", keyword);
      url.searchParams.set("limit", String(limit));
      url.searchParams.set("countrycodes", "vn");
      url.searchParams.set("accept-language", "vi");
      url.searchParams.set("format", "json");

      const response = await fetch(url.toString(), {
        headers: { Accept: "application/json" },
        signal: options?.signal,
      });

      if (!response.ok) {
        return null;
      }

      const data = (await response.json()) as LocationIQSearchItem[];
      if (!Array.isArray(data) || data.length === 0) {
        return [];
      }

      const results = data
        .map((item, index) => {
          const lat = Number(item.lat);
          const lng = Number(item.lon);

          if (!item.display_name || Number.isNaN(lat) || Number.isNaN(lng)) {
            return undefined;
          }

          return {
            id: String(item.place_id ?? item.osm_id ?? `locationiq-${index}`),
            displayName: cleanVietnameseAddress(item.display_name),
            position: { lat, lng },
          };
        })
        .filter((item): item is LocationSearchResult => Boolean(item));

      return results.length > 0 ? results : [];
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        throw error;
      }
    }

    return null;
  },
};

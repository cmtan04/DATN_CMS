import type {
  LocationSearchResult,
  SelectedPosition,
} from "../types/createLocation";

interface NominatimReverseResponse {
  display_name?: string;
}

interface NominatimSearchItem {
  display_name?: string;
  lat?: string;
  lon?: string;
  osm_id?: number;
  place_id?: number;
}

const createNominatimUrl = (path: string) =>
  new URL(`https://nominatim.openstreetmap.org/${path}`);

export const nominatimApi = {
  async reverseGeocode(
    position: SelectedPosition,
    signal: AbortSignal,
  ): Promise<string> {
    const url = createNominatimUrl("reverse");

    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("accept-language", "vi");
    url.searchParams.set("layer", "address");
    url.searchParams.set("lat", String(position.lat));
    url.searchParams.set("lon", String(position.lng));

    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal,
    });

    if (!response.ok) {
      throw new Error("Reverse geocoding failed.");
    }

    const result = (await response.json()) as NominatimReverseResponse;

    if (!result.display_name) {
      throw new Error("Reverse geocoding response is missing display_name.");
    }

    return result.display_name;
  },

  async search(
    keyword: string,
    signal: AbortSignal,
  ): Promise<LocationSearchResult[]> {
    const url = createNominatimUrl("search");

    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("accept-language", "vi");
    url.searchParams.set("countrycodes", "vn");
    url.searchParams.set("limit", "8");
    url.searchParams.set("q", keyword);

    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal,
    });

    if (!response.ok) {
      throw new Error("Location search failed.");
    }

    const results = (await response.json()) as NominatimSearchItem[];

    return results
      .map((item, index) => {
        const lat = Number(item.lat);
        const lng = Number(item.lon);

        if (!item.display_name || Number.isNaN(lat) || Number.isNaN(lng)) {
          return undefined;
        }

        return {
          id: String(
            item.place_id ?? item.osm_id ?? `${item.display_name}-${index}`,
          ),
          displayName: item.display_name,
          position: { lat, lng },
        };
      })
      .filter((item): item is LocationSearchResult => Boolean(item));
  },
};

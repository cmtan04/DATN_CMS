import type {
  GoongAutoCompleteResponse,
  GoongGeocodeResponse,
  GoongPlaceDetailResponse,
  LocationSearchResult,
  SelectedPosition,
  StructuredAddress,
} from "../types";
import { mapGoongResultToStructuredAddress } from "../utils/locationAddress";

export const goongApi = {
  hasKey(): boolean {
    const key = import.meta.env.VITE_GOONG_API_KEY as string | undefined;
    return Boolean(key && key.trim().length > 5);
  },

  getApiKey(): string {
    const key = import.meta.env.VITE_GOONG_API_KEY as string | undefined;
    return key?.trim() ?? "";
  },

  /**
   * Reverse geocode a position using Goong Maps API (100% Vietnamese standard).
   */
  async reverseGeocode(
    position: SelectedPosition,
    signal?: AbortSignal,
  ): Promise<StructuredAddress | null> {
    if (!goongApi.hasKey()) {
      return null;
    }

    try {
      const url = new URL("https://rsapi.goong.io/Geocode");
      url.searchParams.set("latlng", `${position.lat},${position.lng}`);
      url.searchParams.set("api_key", goongApi.getApiKey());

      const response = await fetch(url.toString(), {
        headers: { Accept: "application/json" },
        signal,
      });

      if (!response.ok) {
        return null;
      }

      const data = (await response.json()) as GoongGeocodeResponse;
      if (data.status === "OK" && data.results && data.results.length > 0) {
        return mapGoongResultToStructuredAddress(data.results[0]);
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        throw error;
      }
    }

    return null;
  },

  /**
   * Search places using Goong Maps AutoComplete and Place Detail.
   */
  async search(
    keyword: string,
    options?: { signal?: AbortSignal; limit?: number },
  ): Promise<LocationSearchResult[] | null> {
    if (!goongApi.hasKey()) {
      return null;
    }

    const limit = options?.limit ?? 6;

    try {
      const url = new URL("https://rsapi.goong.io/Place/AutoComplete");
      url.searchParams.set("input", keyword);
      url.searchParams.set("api_key", goongApi.getApiKey());
      url.searchParams.set("limit", String(limit));

      const response = await fetch(url.toString(), {
        headers: { Accept: "application/json" },
        signal: options?.signal,
      });

      if (!response.ok) {
        return null;
      }

      const data = (await response.json()) as GoongAutoCompleteResponse;
      if (
        data.status !== "OK" ||
        !data.predictions ||
        data.predictions.length === 0
      ) {
        return [];
      }

      const resultsWithCoords = await Promise.all(
        data.predictions.slice(0, limit).map(async (pred) => {
          try {
            const detailUrl = new URL("https://rsapi.goong.io/Place/Detail");
            detailUrl.searchParams.set("place_id", pred.place_id);
            detailUrl.searchParams.set("api_key", goongApi.getApiKey());

            const detailRes = await fetch(detailUrl.toString(), {
              headers: { Accept: "application/json" },
              signal: options?.signal,
            });

            if (detailRes.ok) {
              const detailData =
                (await detailRes.json()) as GoongPlaceDetailResponse;
              const location = detailData.result?.geometry?.location;
              if (
                location &&
                !Number.isNaN(location.lat) &&
                !Number.isNaN(location.lng)
              ) {
                return {
                  id: pred.place_id,
                  displayName: pred.description,
                  position: { lat: location.lat, lng: location.lng },
                };
              }
            }
          } catch {
            return undefined;
          }
          return undefined;
        }),
      );

      const validList = resultsWithCoords.filter(
        (item): item is LocationSearchResult => Boolean(item),
      );

      return validList.length > 0 ? validList : [];
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        throw error;
      }
    }

    return null;
  },
};

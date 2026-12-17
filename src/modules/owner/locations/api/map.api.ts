import type {
  LocationSearchResult,
  SelectedPosition,
  StructuredAddress,
} from "../types";
import { goongApi } from "./goong.api";
import { locationIqApi } from "./locationiq.api";

export const mapApi = {
  /**
   * Reverse geocode a position into a structured address.
   * Priority Chain: LocationIQ → Goong Maps → fallback tọa độ thô.
   */
  async reverseGeocode(
    position: SelectedPosition,
    signal?: AbortSignal,
  ): Promise<StructuredAddress> {
    // 1. Thử gọi LocationIQ nếu có API Key (Hạ tầng OSM thương mại cực nhanh + tiếng Việt chuẩn)
    if (locationIqApi.hasKey()) {
      try {
        const locationIqResult = await locationIqApi.reverseGeocode(
          position,
          signal,
        );
        if (locationIqResult) {
          return locationIqResult;
        }
      } catch (error) {
        if (
          error instanceof DOMException &&
          error.name === "AbortError" &&
          signal?.aborted
        ) {
          throw error;
        }
      }
    }

    // 2. Thử gọi Goong Map Reverse Geocoding nếu có API Key (Chuẩn 100% tiếng Việt)
    if (goongApi.hasKey()) {
      try {
        const goongResult = await goongApi.reverseGeocode(position, signal);
        if (goongResult) {
          return goongResult;
        }
      } catch (error) {
        if (
          error instanceof DOMException &&
          error.name === "AbortError" &&
          signal?.aborted
        ) {
          throw error;
        }
      }
    }

    // 3. Fallback an toàn cuối cùng để chỉ hiển thị tọa độ thô
    return {
      fullAddress: `${position.lat.toFixed(5)}, ${position.lng.toFixed(5)}`,
      province: "",
      district: "",
      country: "Việt Nam",
    };
  },

  /**
   * Search for locations by keyword.
   * Priority: LocationIQ Autocomplete → Goong Maps AutoComplete.
   */
  async search(
    keyword: string,
    signal: AbortSignal,
  ): Promise<LocationSearchResult[]> {
    // 1. Thử gọi LocationIQ Autocomplete (phạm vi Việt Nam, tiếng Việt chuẩn) nếu có API Key
    if (locationIqApi.hasKey()) {
      try {
        const locationIqResults = await locationIqApi.search(keyword, {
          signal,
        });
        if (locationIqResults && locationIqResults.length > 0) {
          return locationIqResults;
        }
      } catch (error) {
        if (
          error instanceof DOMException &&
          error.name === "AbortError" &&
          signal?.aborted
        ) {
          throw error;
        }
      }
    }

    // 2. Thử gọi Goong Map AutoComplete & Geocode nếu có API Key
    if (goongApi.hasKey()) {
      try {
        const goongResults = await goongApi.search(keyword, { signal });
        if (goongResults && goongResults.length > 0) {
          return goongResults;
        }
      } catch (error) {
        if (
          error instanceof DOMException &&
          error.name === "AbortError" &&
          signal?.aborted
        ) {
          throw error;
        }
      }
    }

    // 3. Không có kết quả từ cả hai API
    return [];
  },
};

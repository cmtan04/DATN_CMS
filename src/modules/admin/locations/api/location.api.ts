import { axiosClient } from "@shared/services";
import { isMockModeEnabled } from "@shared/services/mock/mockConfig";
import type {
  GetLocations,
  LocationTypeResponse,
  LocationsResponse,
} from "../types";
import { LOCATION_ENDPOINTS } from "./location.endpoint";

export const locationApi = {
  async getAllLocations(query: GetLocations): Promise<LocationsResponse> {
    const { data } = await axiosClient.get<LocationsResponse>(
      LOCATION_ENDPOINTS.GET_ALL_LOCATIONS,
      { params: query },
    );

    return data;
  },

  async listLocations(query: GetLocations): Promise<LocationsResponse> {
    return this.getAllLocations(query);
  },

  async getLocationTypes(): Promise<LocationTypeResponse[]> {
    const { data } = await axiosClient.get<LocationTypeResponse[]>(
      LOCATION_ENDPOINTS.LOCATION_TYPES,
    );

    return data;
  },

  async updateLocationStatus(
    id: string,
    isLocked: boolean,
    lockReason?: string,
  ): Promise<{ id: number | string; isLocked: boolean; isActive?: boolean }> {
    if (isMockModeEnabled()) {
      return { id, isLocked, isActive: !isLocked };
    }
    const trimmedReason = lockReason?.trim();
    const { data } = await axiosClient.patch<{
      id: number | string;
      isLocked: boolean;
      isActive?: boolean;
    }>(`/admin/locations/${id}/status`, {
      isLocked,
      ...(trimmedReason ? { lockReason: trimmedReason } : {}),
    });
    return data;
  },
};

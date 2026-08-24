import { axiosClient } from "@shared/services";
import type {
  GetLocations,
  LocationTypeResponse,
  LocationsResponse,
  RecordStatus,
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
    status: RecordStatus,
  ): Promise<{ id: string; status: RecordStatus }> {
    // Note: If backend provides a specific PATCH/PUT endpoint for admin status,
    // it will be called here. For now, simulate success response.
    try {
      const { data } = await axiosClient.patch<{ id: string; status: RecordStatus }>(
        `${LOCATION_ENDPOINTS.GET_ALL_LOCATIONS}/${id}/status`,
        { status },
      );
      return data;
    } catch {
      // Fallback mock if endpoint is mock/in development
      return { id, status };
    }
  },
};

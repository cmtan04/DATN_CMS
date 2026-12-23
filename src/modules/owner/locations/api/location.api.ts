import { axiosClient } from "@shared/services";
import type {
  CreateLocationPayload,
  GetLocations,
  LocationDetail,
  LocationTypeResponse,
  LocationsResponse,
  ServiceCatalogItem,
  UnlockRequest,
  UpdateLocationPayload,
} from "../types";
import { LOCATION_ENDPOINTS } from "./location.endpoint";

export const locationsApi = {
  async listLocations(query: GetLocations): Promise<LocationsResponse> {
    const { data } = await axiosClient.get<LocationsResponse>(
      LOCATION_ENDPOINTS.LIST_LOCATIONS,
      { params: query },
    );

    return data;
  },

  async getLocationDetail(id: string): Promise<LocationDetail> {
    const { data } = await axiosClient.get<LocationDetail>(`/owner/location/${id}`);
    return data;
  },
  async getLocationTypes(): Promise<LocationTypeResponse[]> {
    const { data } = await axiosClient.get<LocationTypeResponse[]>(
      LOCATION_ENDPOINTS.LOCATION_TYPES,
    );

    return data;
  },

  async getServices(): Promise<ServiceCatalogItem[]> {
    const { data } = await axiosClient.get<ServiceCatalogItem[]>("/services");

    return data;
  },

  async requestUnlock(id: string, message: string): Promise<UnlockRequest> {
    const { data } = await axiosClient.post<UnlockRequest>(
      `/owner/location/${id}/unlock-requests`,
      { message },
    );
    return data;
  },

  async createLocation(
    payload: CreateLocationPayload,
  ): Promise<LocationsResponse> {
    const { data } = await axiosClient.post<LocationsResponse>(
      LOCATION_ENDPOINTS.CREATE_LOCATION,
      payload,
    );

    return data;
  },

  async updateLocation(
    id: string | number,
    payload: UpdateLocationPayload,
  ): Promise<unknown> {
    const { data } = await axiosClient.patch(
      LOCATION_ENDPOINTS.UPDATE_LOCATION(id),
      payload,
    );

    return data;
  },
};

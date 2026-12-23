import { axiosClient } from "@shared/services";
import type {
  CreateLocationPayload,
  CreateUploadSignatureResponse,
  GetLocations,
  LocationDetail,
  LocationTypeResponse,
  LocationsResponse,
  ServiceCatalogItem,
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

  /** Public: refused for a location that is hidden or locked. */
  async getLocationDetail(id: string): Promise<LocationDetail> {
    const { data } = await axiosClient.get<LocationDetail>(`/locations/${id}`);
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

  async createUploadSignature(
    file: File,
  ): Promise<CreateUploadSignatureResponse> {
    const { data } = await axiosClient.post<CreateUploadSignatureResponse>(
      "/upload/signature",
      {
        resourceType: "image",
        purpose: "location",
      },
    );

    if (!data.allowedMimeTypes.includes(file.type)) {
      throw new Error("Only JPEG, PNG, and WebP images are allowed.");
    }

    if (file.size > data.maxFileSize) {
      throw new Error("Image file is too large.");
    }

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

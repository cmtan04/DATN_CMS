import { axiosClient } from "@shared/services";
import type { UserRole } from "@shared/types";
import type {
  CreateLocationPayload,
  CreateUploadSignatureResponse,
  LocationTypeResponse,
  LocationsResponse,
  ServiceCatalogItem,
} from "../types";

export const locationsApi = {
  async listLocations(role: UserRole): Promise<LocationsResponse> {
    const endpoint = role === "host" ? "owner/locations" : "/locations";
    const { data } = await axiosClient.get<LocationsResponse>(endpoint, {
      params: {
        filter: {
          page: 1,
          limit: 10,
        },
      },
    });

    return data;
  },

  async getLocationTypes(): Promise<LocationTypeResponse[]> {
    const { data } = await axiosClient.get<LocationTypeResponse[]>(
      "/locations/location-types",
    );

    return data;
  },

  async getServices(): Promise<ServiceCatalogItem[]> {
    const { data } = await axiosClient.get<ServiceCatalogItem[]>("/services");

    return data;
  },

  async createService(name: string): Promise<ServiceCatalogItem> {
    const { data } = await axiosClient.post<ServiceCatalogItem>("/services", {
      name,
    });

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
      "/locations",
      payload,
    );

    return data;
  },
};

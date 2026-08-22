import type { UploadFile } from "antd";

export interface ServiceConfigValue {
  isFree?: boolean;
  price?: number;
  priceUnit?: string;
}

export interface CreateLocationFormValues {
  name: string;
  description?: string;
  price: number;
  priceUnit: string;
  area: number;
  quantity: number;
  locationTypeId: number;
  fullAddress: string;
  province: string;
  district: string;
  country: string;
  region: string;
  lat: number;
  lng: number;
  images: UploadFile[];
  serviceIds?: number[];
  serviceConfig?: Record<string, ServiceConfigValue>;
}

export interface SelectedPosition {
  lat: number;
  lng: number;
}

export interface LocationSearchResult {
  id: string;
  displayName: string;
  position: SelectedPosition;
}

export interface CreateLocationServicePayload {
  serviceId: number;
  isFree: boolean;
  price?: number;
  priceUnit?: string;
  isActive?: boolean;
}

export interface CreateLocationMediaPayload {
  type: "image";
  url: string;
  displayOrder: number;
}

export interface CreateLocationPayload {
  name: string;
  description?: string;
  price: number;
  priceUnit: string;
  area: number;
  quantity: number;
  locationTypeId: number;
  media?: CreateLocationMediaPayload[];
  address: {
    fullAddress: string;
    province: string;
    district: string;
    country: string;
    region: string;
    lat: number;
    lng: number;
  };
  services?: CreateLocationServicePayload[];
}

export interface CreateLocationRequest {
  payload: CreateLocationPayload;
  mediaFiles: (File | UploadFile)[];
}

export interface CreateUploadSignatureResponse {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  resourceType: "image" | "video";
  uploadUrl: string;
  maxFileSize: number;
  allowedMimeTypes: string[];
}

export interface CloudinaryUploadResponse {
  secure_url?: string;
}

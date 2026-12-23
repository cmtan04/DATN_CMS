import type { UploadFile } from "antd";

export interface ServiceConfigValue {
  isFree?: boolean;
  price?: number;
  priceUnit?: string;
}

export type RentalMode = "NIGHTLY" | "HOURLY" | "BOTH";

export interface CreateLocationFormValues {
  name: string;
  description?: string;
  rentalMode: RentalMode;
  price?: number;
  priceUnit?: string;
  hourlyPrice?: number;
  nightlyPrice?: number;
  minHours?: number;
  bufferMinutes?: number;
  area: number;
  maxGuestCount: number;
  quantity: number;
  locationTypeId: number;
  fullAddress: string;
  province: string;
  district: string;
  country: string;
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

// ── Structured address returned by reverse geocode ──────────────────────
export interface StructuredAddress {
  fullAddress: string;
  province: string;
  district: string;
  country: string;
}

// ── LocationIQ types ────────────────────────────────────────
export interface LocationIQAddress {
  house_number?: string;
  road?: string;
  neighbourhood?: string;
  suburb?: string;
  city_district?: string;
  village?: string;
  town?: string;
  city?: string;
  municipality?: string;
  county?: string;
  state?: string;
  province?: string;
  country?: string;
  country_code?: string;
  postcode?: string;
  tourism?: string;
  office?: string;
  residential?: string;
  amenity?: string;
  shop?: string;
  building?: string;
  school?: string;
  pedestrian?: string;
  hamlet?: string;
  quarter?: string;
  region?: string;
  state_district?: string;
  [key: string]: string | undefined;
}

export interface LocationIQReverseResponse {
  display_name?: string;
  address?: LocationIQAddress;
}

export interface LocationIQSearchItem {
  display_name?: string;
  lat?: string;
  lon?: string;
  osm_id?: number;
  place_id?: number;
}

// ── Goong Maps types ────────────────────────────────────────────────────
export interface GoongAddressComponent {
  long_name: string;
  short_name: string;
  types?: string[];
}

export interface GoongGeocodeResult {
  place_id: string;
  formatted_address: string;
  name?: string;
  address_components?: GoongAddressComponent[];
  geometry?: {
    location?: {
      lat: number;
      lng: number;
    };
  };
  compound?: {
    district?: string;
    commune?: string;
    province?: string;
  };
}

export interface GoongGeocodeResponse {
  results: GoongGeocodeResult[];
  status: string;
}

export interface GoongPrediction {
  place_id: string;
  description: string;
  structured_formatting?: {
    main_text?: string;
    secondary_text?: string;
  };
}

export interface GoongAutoCompleteResponse {
  predictions: GoongPrediction[];
  status: string;
}

export interface GoongPlaceDetailResponse {
  result?: {
    place_id?: string;
    formatted_address?: string;
    name?: string;
    geometry?: {
      location?: {
        lat: number;
        lng: number;
      };
    };
    address_components?: GoongAddressComponent[];
    compound?: {
      district?: string;
      commune?: string;
      province?: string;
    };
  };
  status: string;
}

export interface CreateLocationServicePayload {
  serviceId: number;
  isFree: boolean;
  price?: number;
  priceUnit?: string;
  isActive?: boolean;
}

export interface CreateLocationMediaPayload {
  type: "image" | "video";
  url: string;
  displayOrder: number;
}

export interface CreateLocationPayload {
  name: string;
  description?: string;
  price: number;
  priceUnit: string;
  hourlyPrice?: number;
  nightlyPrice?: number;
  minHours?: number;
  bufferMinutes?: number;
  area: number;
  maxGuestCount: number;
  quantity: number;
  locationTypeId: number;
  media: CreateLocationMediaPayload[];
  address: {
    fullAddress: string;
    province: string;
    district: string;
    country: string;
    lat: number;
    lng: number;
  };
  services?: CreateLocationServicePayload[];
}

export interface CreateLocationRequest {
  payload: Omit<CreateLocationPayload, "media">;
  images: UploadFile[];
}

export interface UpdateLocationPayload {
  name?: string;
  description?: string | null;
  price?: number;
  priceUnit?: string;
  hourlyPrice?: number | null;
  nightlyPrice?: number | null;
  minHours?: number;
  bufferMinutes?: number;
  area?: number;
  maxGuestCount?: number;
  quantity?: number;
  locationTypeId?: number;
  address?: CreateLocationPayload["address"];
  media?: CreateLocationMediaPayload[];
  services?: CreateLocationServicePayload[];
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

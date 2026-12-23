import type { PaginatedMeta } from "@shared/types";

export interface LocationAddress {
  id: number;
  fullAddress: string;
  province: string;
  district: string;
  country: string;
  region: string;
  lat: number;
  lng: number;
}

export interface LocationType {
  id: number;
  name: string;
  code: string;
}

export interface LocationTypeResponse extends LocationType {
  /** False: a location of this type is a single room. */
  canHaveMultiRoom?: boolean;
  /** False: an admin no longer offers this type. */
  isActive?: boolean;
}

export interface LocationMedia {
  id: number;
  type: string;
  url: string;
  displayOrder: number;
}

/** The API gives no id here, only the name. */
export interface LocationService {
  name: string;
  isFree: boolean;
  price?: number;
  priceUnit?: string;
  isActive: boolean;
}

export interface LocationListItem {
  id: number;
  name: string;
  description?: string | null;
  price: number;
  priceUnit: string;
  hourlyPrice?: number | null;
  nightlyPrice?: number | null;
  minHours?: number;
  bufferMinutes?: number;
  area: number;
  maxGuestCount?: number;
  averageRating: number;
  createdAt: string;
  address: LocationAddress | null;
  type: LocationType | null;
  thumbnailMedia: LocationMedia | null;
}

/** What the list leaves out. */
export interface LocationDetail {
  media: LocationMedia[];
  services: LocationService[];
}

export interface LocationsResponse {
  data: LocationListItem[];
  meta: PaginatedMeta;
}

export interface ServiceCatalogItem {
  id: number;
  name: string;
  isActive?: boolean;
}

export type SortBy = "price" | "area" | "averageRating" | "createdAt";
export type SortOrder = "ASC" | "DESC";

export interface GetLocations {
  page: number;
  limit: number;
  sortBy?: SortBy;
  sortOrder?: SortOrder;
  keyword?: string;
  status?: string;
  locationTypeId?: string;
}

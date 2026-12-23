import { axiosClient } from "@shared/services";
import type {
  GetLocations,
  LocationDetail,
  LocationTypeResponse,
  LocationsResponse,
} from "../types";
import { PAYOS_TIMEOUT } from "../../transfers/api";
import { LOCATION_ENDPOINTS } from "./location.endpoint";

/** Bookings still to come, that locking may cancel. */
export interface UpcomingBookings {
  count: number;
  paidCount: number;
  depositTotal: number;
}

export interface LocationStatusInput {
  isLocked: boolean;
  lockReason?: string;
  /** Cancels upcoming bookings, at most 200 a call, with a full refund. */
  cancelBookings?: boolean;
}

export interface LocationStatusResult {
  id: number;
  isLocked: boolean;
  isActive: boolean;
  /** Present only when bookings were to be cancelled. */
  bookings?: { cancelled: number; failed: number[]; remaining: number };
}

export const locationApi = {
  async getAllLocations(query: GetLocations): Promise<LocationsResponse> {
    const { data } = await axiosClient.get<LocationsResponse>(
      LOCATION_ENDPOINTS.GET_ALL_LOCATIONS,
      { params: query },
    );

    return data;
  },

  async getLocation(id: number): Promise<LocationDetail> {
    const { data } = await axiosClient.get<LocationDetail>(`/admin/locations/${id}`);
    return data;
  },

  async listLocations(query: GetLocations): Promise<LocationsResponse> {
    return this.getAllLocations(query);
  },

  async getLocationTypes(): Promise<LocationTypeResponse[]> {
    const { data } = await axiosClient.get<LocationTypeResponse[]>(
      LOCATION_ENDPOINTS.LOCATION_TYPES,
    );

    return Array.isArray(data) ? data : [];
  },

  async getUpcomingBookings(id: string) {
    const { data } = await axiosClient.get<UpcomingBookings>(
      `/admin/locations/${id}/upcoming-bookings`,
    );
    return data;
  },

  async updateLocationStatus(id: string, input: LocationStatusInput) {
    const { data } = await axiosClient.patch<LocationStatusResult>(
      `/admin/locations/${id}/status`,
      input,
      // Payment links are closed on payOS one booking after another.
      input.cancelBookings ? PAYOS_TIMEOUT : undefined,
    );
    return data;
  },
};

import { axiosClient } from "@shared/services";

/** Starts the 24 hours a guest has to say that they did come. */
export async function reportNoShow(bookingCode: string) {
  const { data } = await axiosClient.post<{ guestDeadline: string }>(
    `/owner/bookings/${encodeURIComponent(bookingCode)}/no-show`,
  );
  return data;
}

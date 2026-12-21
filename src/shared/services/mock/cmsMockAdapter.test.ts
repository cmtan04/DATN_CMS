import { describe, it, expect, beforeEach } from "vitest";
import type { InternalAxiosRequestConfig } from "axios";
import { cmsMockAdapter, resetCmsMockState } from "./cmsMockAdapter";

const callMock = (method: string, url: string, data?: unknown) =>
  cmsMockAdapter({
    method,
    url,
    data,
    headers: {},
  } as InternalAxiosRequestConfig);

describe("cmsMockAdapter", () => {
  beforeEach(() => {
    localStorage.clear();
    resetCmsMockState();
  });

  it("handles categories, refunds, and QR check-in/out", async () => {
    const cats = await callMock("get", "/locations/location-types");
    expect(cats.status).toBe(200);
    expect(cats.data.length).toBeGreaterThan(0);

    const refunds = await callMock("get", "/admin/refunds");
    expect(refunds.status).toBe(200);
    expect(refunds.data.data.length).toBeGreaterThan(0);

    const checkIn = await callMock("post", "/booking/check-in", {
      bookingCode: "SHB-20261221-01",
    });
    expect(checkIn.status).toBe(200);
    expect(checkIn.data.booking.status).toBe("CHECKED_IN");

    const checkOut = await callMock("post", "/booking/complete", {
      bookingCode: "SHB-20261221-01",
    });
    expect(checkOut.status).toBe(200);
    expect(checkOut.data.booking.status).toBe("COMPLETED");
  });
});

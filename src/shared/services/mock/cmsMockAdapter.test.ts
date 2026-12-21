import { describe, it, expect, beforeEach } from "vitest";
import type { InternalAxiosRequestConfig } from "axios";
import { cmsMockAdapter, resetCmsMockState } from "./cmsMockAdapter";

const callMock = (
  method: string,
  url: string,
  data?: unknown,
  params?: Record<string, unknown>,
) =>
  cmsMockAdapter({
    method,
    url,
    data,
    params,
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

  it("returns AdminOwner schema and updates owner status", async () => {
    const list = await callMock("get", "/admin/owners", undefined, {
      status: "pending",
    });
    expect(list.status).toBe(200);
    expect(list.data.data.length).toBeGreaterThan(0);
    const pendingOwner = list.data.data[0];
    expect(pendingOwner.ownerRequestStatus).toBe(1);
    expect(pendingOwner.profile.fullName).toBeTruthy();

    const updated = await callMock(
      "patch",
      `/admin/owners/${pendingOwner.id}/status`,
      { status: "approved" },
    );
    expect(updated.data.ownerRequestStatus).toBe(2);
  });

  it("filters location reviews and persists reply and visibility updates", async () => {
    const res = await callMock("get", "/location-reviews/location/1");
    expect(res.status).toBe(200);
    expect(res.data.items.length).toBe(2);

    const reply = await callMock("patch", "/location-reviews/2/reply", {
      ownerReply: "Cảm ơn bạn đã góp ý!",
    });
    expect(reply.data.ownerReply).toBe("Cảm ơn bạn đã góp ý!");

    const vis = await callMock("patch", "/location-reviews/2/visibility", {
      isHidden: true,
    });
    expect(vis.data.isHidden).toBe(true);
  });
});

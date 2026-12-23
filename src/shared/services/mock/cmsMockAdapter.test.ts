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

  it("filters and pages refunds, and walks one through a manual transfer", async () => {
    const list = async (params: Record<string, unknown>) =>
      (await callMock("get", "/admin/refunds", undefined, params)).data;

    expect((await list({ limit: 2, page: 3 })).data).toHaveLength(1);
    expect((await list({ limit: 2 })).meta).toMatchObject({ total: 5, totalPages: 3 });
    expect(
      (await list({ sortBy: "amount", sortOrder: "ASC" })).data[0].refundAmount,
    ).toBe(90000);

    const [pending] = (await list({ status: "PENDING", search: "gia huy" })).data;
    const url = `/admin/refunds/${pending.id}`;
    const settle = { status: "COMPLETED", transferReference: "FT1" };
    await expect(callMock("patch", url, settle)).rejects.toMatchObject({
      response: { status: 409 },
    });
    const claimed = await callMock("post", `${url}/manual-claim`);
    expect(claimed.data).toMatchObject({ status: "MANUAL", manualBy: 1 });
    expect((await callMock("patch", url, settle)).data).toMatchObject(settle);
  });

  it("answers a question and hides it", async () => {
    const waiting = () =>
      callMock("get", "/owner/questions", undefined, { answered: false });
    expect((await waiting()).data.unansweredCount).toBe(1);

    await callMock("patch", "/owner/questions/1/answer", { answer: "Có ạ" });
    expect((await waiting()).data.unansweredCount).toBe(0);

    await callMock("patch", "/admin/location-questions/1/visibility", { isHidden: true });
    const hidden = await callMock("get", "/admin/location-questions", undefined, {
      isHidden: true,
      search: "có ạ",
    });
    expect(hidden.data.data).toMatchObject([{ id: 1, answer: "Có ạ" }]);
  });
});

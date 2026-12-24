import { describe, it, expect, beforeEach, vi } from "vitest";
import type { InternalAxiosRequestConfig } from "axios";
import { cmsMockAdapter, resetCmsMockState, switchCmsMockRole } from "./cmsMockAdapter";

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

  it("marks all of the current account's notifications as read, and no other's", async () => {
    const list = async () =>
      (await callMock("get", "/notifications/me")).data as { unreadCount: number };
    const { unreadCount } = await list();
    expect(unreadCount).toBeGreaterThan(0);
    switchCmsMockRole("owner");
    const others = (await list()).unreadCount;
    switchCmsMockRole("admin");
    expect((await callMock("patch", "/notifications/read-all")).data).toEqual({ updated: unreadCount });
    expect((await list()).unreadCount).toBe(0);
    switchCmsMockRole("owner");
    expect((await list()).unreadCount).toBe(others);
    expect(others).toBeGreaterThan(0);
  });

  it("runs the whole unlock cycle and keeps switched-off services off", async () => {
    const detail = async (role = "owner/location") =>
      (await callMock("get", `/${role}/1`)).data;
    await callMock("patch", "/owner/location/1", {
      services: [{ serviceId: 1, isFree: true, isActive: false }],
    });
    await callMock("patch", "/admin/locations/1/status", { isLocked: true, lockReason: "Ảnh sai" });
    expect(await detail()).toMatchObject({
      isLocked: true,
      lockReason: "Ảnh sai",
      lockedAt: expect.any(String),
      unlockRequest: null,
      services: [{ serviceId: 1, isActive: false }],
    });
    await expect(callMock("patch", "/owner/location/1", { isActive: true })).rejects.toMatchObject({
      response: { status: 403 },
    });

    const listed = async () =>
      (await callMock("get", "/owner/location")).data.data.find(({ id }: { id: number }) => id === 1);
    await callMock("patch", "/owner/location/1", {
      media: [
        { type: "video", url: "v.mp4", displayOrder: 1 },
        { type: "image", url: "bia.jpg", displayOrder: 2 },
      ],
    });
    expect(await listed()).toMatchObject({ isLocked: true, thumbnailMedia: { url: "bia.jpg" } });

    const ask = (message: string) =>
      callMock("post", "/owner/location/1/unlock-requests", { message });
    const { data: first } = await ask("Đã thay ảnh");
    await expect(ask("Nữa")).rejects.toMatchObject({ response: { status: 409 } });
    const queue = await callMock("get", "/admin/location-unlock-requests", undefined, {
      status: "PENDING",
    });
    expect(queue.data).toMatchObject({
      pendingCount: 1,
      data: [{ message: "Đã thay ảnh", location: { id: 1, lockReason: "Ảnh sai" } }],
    });
    const reject = () =>
      callMock("patch", `/admin/location-unlock-requests/${first.id}/reject`, { reason: "Còn ảnh cũ" });
    await reject();
    await expect(reject()).rejects.toMatchObject({ response: { status: 409 } });
    expect((await detail()).unlockRequest).toMatchObject({
      status: "REJECTED",
      rejectReason: "Còn ảnh cũ",
    });

    const bellOf = async (role: "admin" | "owner") => {
      const { id } = switchCmsMockRole(role);
      const { data } = await callMock("get", "/notifications/me");
      expect(data.items.every((item: { userId: number }) => item.userId === id)).toBe(true);
      expect(data.unreadCount).toBe(data.items.filter(({ isRead }: { isRead: boolean }) => !isRead).length);
      return data.items[0].type;
    };
    expect(await bellOf("owner")).toBe("LOCATION_UNLOCK_REJECTED");
    expect(await bellOf("admin")).toBe("LOCATION_UNLOCK_REQUESTED");

    await ask("Đã xóa ảnh cũ");
    await callMock("patch", "/admin/locations/1/status", { isLocked: false });
    expect(await detail("admin/locations")).toMatchObject({
      isLocked: false,
      lockReason: null,
      unlockRequest: null,
    });
    const all = await callMock("get", "/admin/location-unlock-requests");
    expect(all.data).toMatchObject({ pendingCount: 0, data: [{ status: "APPROVED" }, { status: "REJECTED" }] });
    await callMock("patch", "/owner/location/1", { isActive: true });
    const list = await callMock("get", "/owner/location");
    expect(list.data.data.find(({ id }: { id: number }) => id === 1)).toMatchObject({
      status: "active",
      isActive: true,
    });
  });

  it("runs the whole unlock cycle of an account", async () => {
    const email = "kiet.hoang@stayhub.vn";
    const signIn = (address = email) =>
      callMock("post", "/auth/sign-in", { email: address, password: "x" });
    const lockOf = async () =>
      signIn().then(() => undefined, ({ response }) => {
        expect(response).toMatchObject({ status: 401, data: { code: "AUTH_ACCOUNT_BLOCKED" } });
        return response.data.lock;
      });
    const ask = (message: string, address = email) =>
      callMock("post", "/auth/unlock-requests", { email: address, password: "x", message });

    expect(await lockOf()).toMatchObject({ unlockRequest: null });
    await expect(ask("Xin mở", "huy.pham@stayhub.vn")).rejects.toMatchObject({ response: { status: 409 } });
    const { data: first } = await ask("Tôi đã sửa");
    expect(first).toMatchObject({ status: "PENDING", message: "Tôi đã sửa" });
    await expect(ask("Nữa")).rejects.toMatchObject({ response: { status: 409 } });
    expect((await lockOf()).unlockRequest).toEqual(first);

    switchCmsMockRole("admin");
    expect((await callMock("get", "/notifications/me")).data.items[0].type).toBe("ACCOUNT_UNLOCK_REQUESTED");
    const queue = () =>
      callMock("get", "/admin/account-unlock-requests", undefined, { status: "PENDING", search: "kiệt" });
    expect((await queue()).data).toMatchObject({
      pendingCount: 1,
      data: [{ id: first.id, user: { id: 105, email, status: 2, userRole: 2 } }],
    });
    const reject = () =>
      callMock("patch", `/admin/account-unlock-requests/${first.id}/reject`, { reason: "Chưa đủ" });
    await reject();
    await expect(reject()).rejects.toMatchObject({ response: { status: 409 } });
    expect((await lockOf()).unlockRequest).toMatchObject({ status: "REJECTED", rejectReason: "Chưa đủ" });

    await ask("Lần hai");
    await callMock("patch", "/admin/users/105/status", { status: 0 });
    expect(await lockOf()).toBeUndefined();
    const all = await callMock("get", "/admin/account-unlock-requests");
    expect(all.data).toMatchObject({
      pendingCount: 0,
      data: [{ status: "APPROVED", user: { status: 0 } }, { status: "REJECTED" }],
    });

    // Locked again, it starts over with the new reason.
    await callMock("patch", "/admin/users/105/status", { status: 2, reason: "Spam" });
    expect(await lockOf()).toMatchObject({
      reason: "Spam",
      lockedAt: expect.any(String),
      unlockRequest: null,
    });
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

  it("shows a location's guests, images and services after they are saved", async () => {
    const media = [{ type: "image", url: "https://img.test/a.jpg", displayOrder: 1 }];
    await callMock("patch", "/owner/location/1", {
      maxGuestCount: 6,
      media,
      services: [{ serviceId: 1, isFree: true }],
    });
    const { data } = await callMock("get", "/locations/1");
    expect(data).toMatchObject({
      maxGuestCount: 6,
      media,
      services: [{ name: "Wi-Fi tốc độ cao", isFree: true }],
    });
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

  it("blocks removing the role of an owner with open bookings", async () => {
    const { data } = await callMock("get", "/admin/owners/102/revocation");
    expect(data).toMatchObject({ canRevoke: false, payoutsWithoutAccount: { count: 0 } });
    expect(data.openBookings).toBeGreaterThan(0);
    expect(data.payablePayouts.count).toBeGreaterThan(0);
    await expect(
      callMock("post", "/admin/owners/102/revoke", { reason: "Vi phạm" }),
    ).rejects.toMatchObject({ response: { status: 409 } });
  });

  it("removes the owner role, hides the places and keeps the debt", async () => {
    expect((await callMock("get", "/admin/owners/205/revocation")).data.canRevoke).toBe(true);
    expect((await callMock("get", "/admin/owners/202/revocation")).data).toMatchObject({
      canRevoke: true,
      payoutsWithoutAccount: { count: 1, amount: 150_000 },
      activeLocations: 1,
    });
    const { data } = await callMock("post", "/admin/owners/202/revoke", { reason: "Vi phạm" });
    expect(data).toEqual({ id: 202, userRole: 2, hiddenLocations: 1 });

    const owners = (await callMock("get", "/admin/owners")).data.data as { id: number }[];
    expect(owners.map(({ id }) => id)).not.toContain(202);
    const places = (await callMock("get", "/admin/locations", undefined, { limit: 50 })).data
      .data as { id: number; isActive: boolean }[];
    expect(places.find(({ id }) => id === 5)?.isActive).toBe(false);
    await expect(callMock("get", "/admin/owners/202/revocation")).rejects.toMatchObject({
      response: { status: 400 },
    });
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

  it("sends approved refunds and payouts, which succeed a little later", async () => {
    for (const source of ["refunds", "payouts"]) {
      const preview = (await callMock("get", `/admin/${source}/approval-preview`)).data;
      expect(preview.count).toBeGreaterThan(0);
      const { ids, fingerprint } = preview;
      const { data } = await callMock("post", `/admin/${source}/approve-all`, { ids, fingerprint });
      expect(data.approved).toBe(ids.length);
      const [transfer] = (await callMock("get", `/admin/${source}/${ids[0]}/transfers`)).data;
      expect(transfer.status).toBe("SENT");
      await expect(
        callMock("post", `/admin/${source}/${ids[0]}/approve`, { fingerprint }),
      ).rejects.toMatchObject({ response: { status: 409 } });
    }
    const now = Date.now();
    vi.spyOn(Date, "now").mockReturnValue(now + 6_000);
    const paid = (await callMock("get", "/admin/payouts", undefined, { status: "PAID" })).data;
    vi.restoreAllMocks();
    expect(paid.data.length).toBeGreaterThan(1);
  });

  it("walks a payout through a manual transfer and shows it to the owner", async () => {
    const url = "/admin/payouts/501";
    expect((await callMock("get", url)).data.bank).toBeNull();
    const claimed = (await callMock("post", `${url}/claim`)).data;
    expect(claimed.bank.accountNumber).toBe("0021009876543");
    await callMock("post", `${url}/release`, { claimVersion: 1, reason: "Nhầm" });
    await callMock("post", `${url}/claim`);
    const paid = (
      await callMock("post", `${url}/confirm`, { claimVersion: 2, transferReference: "FT1" })
    ).data;
    expect(paid.status).toBe("PAID");
    expect(paid.history.map((h: { action: string }) => h.action)).toEqual([
      "CLAIM", "RELEASE", "CLAIM", "CONFIRM",
    ]);

    switchCmsMockRole("owner");
    const mine = (await callMock("get", "/owner/payouts", undefined, { status: "PAID" })).data;
    expect(mine.data.some((p: { transferReference: string }) => p.transferReference === "FT1")).toBe(true);
    const saved = (
      await callMock("put", "/owner/bank-account", {
        bankBin: "970416", accountNumber: "123456789", accountHolder: "tran bao", currentPassword: "x",
      })
    ).data;
    expect(saved).toMatchObject({ accountNumberMasked: "****6789", accountHolder: "TRAN BAO", processingPayouts: 0 });
  });

  it("cancels, decides and locks as the API does", async () => {
    const list = async (params = {}) =>
      (await callMock("get", "/admin/bookings", undefined, params)).data;
    const [dispute] = (await list({ noShowState: "DISPUTED" })).data;
    expect((await list()).meta.disputedCount).toBe(1);
    await callMock("post", `/admin/bookings/${dispute.id}/no-show-decision`, {
      guestStayed: false, note: "x",
    });
    expect((await list()).meta.disputedCount).toBe(0);

    const upcoming = "/admin/locations/1/upcoming-bookings";
    expect((await callMock("get", upcoming)).data).toEqual({
      count: 2, paidCount: 2, depositTotal: 667500,
    });
    const locked = await callMock("patch", "/admin/locations/1/status", {
      isLocked: true, lockReason: "x", cancelBookings: true,
    });
    expect(locked.data).toMatchObject({ isLocked: true, bookings: { cancelled: 2, remaining: 0 } });
    expect((await callMock("get", upcoming)).data.count).toBe(0);
    expect((await list({ search: "SHB-20261221-01" })).data[0]).toMatchObject({
      status: 3, cancelledByAdmin: true, cancelReason: "x",
    });
    // What the guest wrote is not for the owner.
    const mine = await callMock("get", "/owner/bookings");
    expect(JSON.stringify(mine.data)).not.toContain("arrivalNote");
  });
});

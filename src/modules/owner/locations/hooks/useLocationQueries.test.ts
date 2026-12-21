import { describe, expect, it } from "vitest";
import { mapLocationToRecord } from "./useLocationQueries";
import type { LocationListItem } from "../types";

describe("mapLocationToRecord (UC-07.5)", () => {
  const base = {
    id: 1,
    name: "StayHub Villa",
    description: "Nice",
    price: 1000000,
    priceUnit: "đêm",
    area: 50,
    createdAt: "2026-12-21T00:00:00.000Z",
    type: { id: 2, name: "Villa" },
    address: { province: "Hà Nội", district: "Tây Hồ" },
  } as unknown as LocationListItem;

  it("maps isLocked=true to locked and statusReadonly=true", () => {
    const rec = mapLocationToRecord({ ...base, isLocked: true, isActive: false } as LocationListItem);
    expect(rec.status).toBe("locked");
    expect(rec.statusReadonly).toBe(true);
  });

  it("maps isActive=false (unlocked) to hidden and editable", () => {
    const rec = mapLocationToRecord({ ...base, isLocked: false, isActive: false } as LocationListItem);
    expect(rec.status).toBe("hidden");
    expect(rec.statusReadonly).toBe(false);
  });

  it("maps isActive=true (unlocked) to active and editable", () => {
    const rec = mapLocationToRecord({ ...base, isLocked: false, isActive: true } as LocationListItem);
    expect(rec.status).toBe("active");
    expect(rec.statusReadonly).toBe(false);
  });
});

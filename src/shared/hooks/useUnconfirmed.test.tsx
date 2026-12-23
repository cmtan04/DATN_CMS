import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useUnconfirmed } from "./useUnconfirmed";

const refused = { response: { status: 409, data: { message: "Đã đổi" } } };

describe("useUnconfirmed", () => {
  beforeEach(() => void vi.useFakeTimers({ now: 1_000 }));
  afterEach(() => void vi.useRealTimers());

  it("trusts everything until an action fails", () => {
    const { result } = renderHook(() => useUnconfirmed());
    expect(result.current.isStale(0)).toBe(false);
    expect(result.current.isUnknown(1)).toBe(false);
  });

  it("trusts only data read after the failure", () => {
    const { result } = renderHook(() => useUnconfirmed());
    act(() => result.current.report(refused, [1]));
    expect(result.current.isStale(0)).toBe(true);
    expect(result.current.isStale(999)).toBe(true);
    expect(result.current.isStale(1_000)).toBe(true);
    expect(result.current.isStale(1_001)).toBe(false);
    expect(result.current.isUnknown(1)).toBe(false);
  });

  it("trusts only data read after a success", () => {
    const { result } = renderHook(() => useUnconfirmed());
    act(() => result.current.changed());
    expect(result.current.isStale(1_000)).toBe(true);
    expect(result.current.isStale(1_001)).toBe(false);
  });

  it("stops doubting a row once its state is known", () => {
    const { result } = renderHook(() => useUnconfirmed());
    act(() => result.current.report(new Error("timeout"), [1, 2]));
    act(() => result.current.settle([1, 5]));
    expect([1, 2].map(result.current.isUnknown)).toEqual([false, true]);
  });

  it("keeps doubting every row whose action got no answer", () => {
    const { result } = renderHook(() => useUnconfirmed());
    act(() => result.current.report(new Error("timeout"), [1, 2]));
    act(() => result.current.report(refused, [3]));
    expect([1, 2, 3].map(result.current.isUnknown)).toEqual([true, true, false]);
  });
});

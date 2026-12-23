import { describe, expect, it } from "vitest";
import { extractApiError } from "./apiError";

const apiError = (message: unknown) => ({ response: { data: { message } } });

describe("extractApiError", () => {
  it("shows the reason from the API, joining validation messages", () => {
    expect(extractApiError(apiError("Đã có người nhận"), "Lỗi")).toBe("Đã có người nhận");
    expect(extractApiError(apiError(["a", "b"]), "Lỗi")).toBe("a, b");
  });

  it("falls back when the API gave no reason", () => {
    expect(extractApiError(apiError("  "), "Lỗi")).toBe("Lỗi");
    expect(extractApiError(apiError([]), "Lỗi")).toBe("Lỗi");
    expect(extractApiError(new Error("Network Error"), "Lỗi")).toBe("Lỗi");
  });
});

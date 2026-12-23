import { describe, expect, it } from "vitest";
import {
  extractActionError,
  extractApiError,
  extractMoneyError,
  isOutcomeUnknown,
  NotSentError,
} from "./apiError";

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

describe("isOutcomeUnknown", () => {
  const answered = (status: number, data?: unknown) => ({ response: { status, data } });

  it.each([
    ["no answer", new Error("timeout of 60000ms exceeded")],
    ["a proxy page", answered(502, "<html>Bad gateway</html>")],
    ["a proxy timeout", answered(504)],
    ["a crash", answered(500, { message: "Internal server error" })],
    ["a proxy 503", answered(503, "<html></html>")],
  ])("does not take %s for a failure", (_, error) => {
    expect(isOutcomeUnknown(error)).toBe(true);
    expect(extractMoneyError(error, "Lỗi")).toMatch(/^Chưa rõ kết quả/);
    expect(extractActionError(error, "Lỗi")).toMatch(/^Chưa rõ kết quả/);
  });

  it.each([400, 403, 409, 429, 503])("trusts a %i that gives a reason", (status) => {
    const error = answered(status, { message: "Lý do" });
    expect(isOutcomeUnknown(error)).toBe(false);
    expect(extractMoneyError(error, "Lỗi")).toBe("Lý do");
    expect(extractActionError(error, "Lỗi")).toBe("Lý do");
  });

  it("knows when nothing was sent", () => {
    const error = new NotSentError("Chưa gửi");
    expect(isOutcomeUnknown(error)).toBe(false);
    expect(extractActionError(error, "Lỗi")).toBe("Chưa gửi");
  });
});

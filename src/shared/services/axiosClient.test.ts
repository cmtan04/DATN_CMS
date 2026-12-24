import axios, { AxiosError } from "axios";
import { afterEach, expect, it, vi } from "vitest";
import { axiosClient, setSessionExpiredHandler } from "./axiosClient";

afterEach(() => {
  localStorage.clear();
  setSessionExpiredHandler(null);
});

it.each(["/auth/sign-in", "/auth/unlock-requests"])(
  "leaves the saved session alone when %s is refused",
  async (url) => {
    localStorage.setItem("accessToken", "old-access");
    localStorage.setItem("refreshToken", "old-refresh");
    const refresh = vi.spyOn(axios, "post").mockRejectedValue(new Error("refused"));
    const expired = vi.fn();
    setSessionExpiredHandler(expired);
    const adapter = vi.fn(async (config) => {
      throw new AxiosError("401", "ERR", config, undefined, {
        status: 401, statusText: "", data: {}, headers: {}, config,
      });
    });
    await expect(axiosClient.post(url, {}, { adapter })).rejects.toMatchObject({
      response: { status: 401 },
    });
    expect(adapter).toHaveBeenCalledTimes(1);
    expect(refresh).not.toHaveBeenCalled();
    expect(expired).not.toHaveBeenCalled();
    expect(localStorage.getItem("refreshToken")).toBe("old-refresh");
  },
);

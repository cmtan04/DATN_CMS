import axios from "axios";
import { beforeEach, expect, it, vi } from "vitest";
import { axiosClient } from "./axiosClient";
import { uploadImageWithSignature, uploadVideoWithSignature } from "./upload.service";

const MB = 1024 * 1024;
const fileOf = (type: string, size = 1) => {
  const file = new File(["x"], "tep", { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
};
const sign = vi.spyOn(axiosClient, "post");
const send = vi.spyOn(axios, "post");

beforeEach(() => {
  vi.clearAllMocks();
  sign.mockResolvedValue({ data: { uploadUrl: "https://upload.test", folder: "f" } });
  send.mockResolvedValue({ data: { secure_url: "https://img.test/x" } });
});

// The API refuses to sign a video for a location.
it.each(["video/mp4", "video/webm", "video/quicktime"])("signs %s as a general video", async (type) => {
  expect(await uploadVideoWithSignature(fileOf(type, 50 * MB))).toBe("https://img.test/x");
  expect(sign).toHaveBeenCalledWith("/upload/signature", { resourceType: "video", purpose: "general" });
});

it("signs an image for its purpose", async () => {
  await uploadImageWithSignature(fileOf("image/png"), "location");
  expect(sign).toHaveBeenCalledWith("/upload/signature", { resourceType: "image", purpose: "location" });
});

it("refuses other types and large files before asking for a signature", async () => {
  await expect(uploadVideoWithSignature(fileOf("video/x-msvideo"))).rejects.toThrow("MP4, WebM hoặc MOV");
  await expect(uploadVideoWithSignature(fileOf("video/mp4", 50 * MB + 1))).rejects.toThrow("50 MB");
  await expect(uploadImageWithSignature(fileOf("video/mp4"))).rejects.toThrow("JPEG, PNG hoặc WebP");
  await expect(uploadImageWithSignature(fileOf("image/png", 10 * MB + 1))).rejects.toThrow("10 MB");
  expect(sign).not.toHaveBeenCalled();
});

it("obeys a smaller limit of the server", async () => {
  sign.mockResolvedValue({ data: { uploadUrl: "https://upload.test", maxFileSize: MB } });
  await expect(uploadVideoWithSignature(fileOf("video/mp4", 2 * MB))).rejects.toThrow("1 MB");
  expect(send).not.toHaveBeenCalled();
});

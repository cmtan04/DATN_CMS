import type { UploadFile } from "antd";
import { expect, it, vi } from "vitest";
import * as uploads from "@shared/services/upload.service";
import { toUploadFiles, uploadLocationMedia, validateLocationMedia } from "./createLocationRequest";

const MB = 1024 * 1024;
let uid = 0;
const picked = (type: string, size = 1): UploadFile => {
  const originFileObj = new File(["x"], "tep", { type });
  Object.defineProperty(originFileObj, "size", { value: size });
  return { uid: `${++uid}`, name: "tep", type, originFileObj } as unknown as UploadFile;
};
const image = () => picked("image/png");
const saved = (count: number) =>
  toUploadFiles(
    Array.from({ length: count }, (_, id) => ({ id, type: "IMAGE", url: `https://img.test/${id}`, displayOrder: id })),
  );

it.each<[string, UploadFile[]]>([
  ["ít nhất 1 ảnh", []],
  ["ít nhất 1 ảnh", [picked("video/mp4")]],
  ["tối đa 1 video", [image(), picked("video/mp4"), picked("video/webm")]],
  ["tối đa 8 tệp", Array.from({ length: 9 }, image)],
  ["MP4, WebM, MOV", [image(), picked("application/pdf")]],
  ["MP4, WebM, MOV", [image(), picked("video/x-msvideo")]],
  ["10 MB", [picked("image/png", 10 * MB + 1)]],
  ["50 MB", [image(), picked("video/mp4", 50 * MB + 1)]],
])("refuses: %s", async (reason, files) => {
  await expect(validateLocationMedia(files)).rejects.toThrow(reason);
});

it("accepts seven images and a video, also a saved one", async () => {
  const images = Array.from({ length: 7 }, image);
  await validateLocationMedia([picked("video/quicktime", 50 * MB), ...images]);
  const [video] = toUploadFiles([{ id: 1, type: "video", url: "https://img.test/v", displayOrder: 1 }]);
  await validateLocationMedia([video, ...images]);
  await expect(validateLocationMedia([video, picked("video/mp4"), image()])).rejects.toThrow("1 video");
});

it("leaves alone what was saved before the limits, until it changes", async () => {
  const ten = saved(10);
  await validateLocationMedia(ten, ten);
  await validateLocationMedia(undefined, []);
  await expect(validateLocationMedia(ten.slice(1), ten)).rejects.toThrow("8 tệp");
});

it("uploads a new video as a video", async () => {
  vi.spyOn(uploads, "uploadVideoWithSignature").mockResolvedValue("https://img.test/new.mp4");
  expect(await uploadLocationMedia([...saved(1), picked("video/mp4")])).toEqual([
    { type: "image", url: "https://img.test/0", displayOrder: 1 },
    { type: "video", url: "https://img.test/new.mp4", displayOrder: 2 },
  ]);
});

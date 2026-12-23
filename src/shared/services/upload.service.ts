import axios from "axios";
import { axiosClient } from "./axiosClient";
import { isMockModeEnabled } from "./mock/mockConfig";

export interface UploadSignatureResponse {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  resourceType: "image" | "video";
  uploadUrl: string;
  maxFileSize: number;
  allowedMimeTypes: string[];
}

/** The limits of the API, checked before a file is sent. */
export const UPLOAD_LIMITS = {
  image: {
    types: ["image/jpeg", "image/png", "image/webp"],
    maxSize: 10 * 1024 * 1024,
    label: "ảnh",
    formats: "JPEG, PNG hoặc WebP",
  },
  video: {
    types: ["video/mp4", "video/webm", "video/quicktime"],
    maxSize: 50 * 1024 * 1024,
    label: "video",
    formats: "MP4, WebM hoặc MOV",
  },
};

const uploadWithSignature = async (
  file: File,
  resourceType: "image" | "video",
  purpose: "general" | "location",
): Promise<string> => {
  const { types, maxSize, label, formats } = UPLOAD_LIMITS[resourceType];
  const check = (allowedTypes: string[], limit: number) => {
    if (!allowedTypes.includes(file.type)) {
      throw new Error(`Chỉ hỗ trợ ${label} định dạng ${formats}.`);
    }
    if (file.size > limit) {
      throw new Error(
        `Dung lượng ${label} vượt quá giới hạn cho phép (${Math.round(limit / (1024 * 1024))} MB).`,
      );
    }
  };
  check(types, maxSize);

  // Demo without a backend: the preview lasts until the page is reloaded.
  if (isMockModeEnabled()) return URL.createObjectURL(file);

  const { data: signature } = await axiosClient.post<UploadSignatureResponse>(
    "/upload/signature",
    { resourceType, purpose },
  );
  check(
    signature.allowedMimeTypes?.length ? signature.allowedMimeTypes : types,
    signature.maxFileSize || maxSize,
  );

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", signature.apiKey);
  formData.append("timestamp", String(signature.timestamp));
  formData.append("signature", signature.signature);
  formData.append("folder", signature.folder);

  const { data: uploadResult } = await axios.post<{ secure_url?: string }>(
    signature.uploadUrl,
    formData,
  );

  if (!uploadResult?.secure_url) {
    throw new Error(`Tải ${label} lên thất bại. Vui lòng thử lại.`);
  }

  return uploadResult.secure_url;
};

export const uploadImageWithSignature = (
  file: File,
  purpose: "general" | "location" = "general",
) => uploadWithSignature(file, "image", purpose);

/** The API signs only images for a location, so a video is a general one. */
export const uploadVideoWithSignature = (file: File) =>
  uploadWithSignature(file, "video", "general");

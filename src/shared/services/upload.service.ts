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

const DEFAULT_ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const FALLBACK_MAX_IMAGE_SIZE = 10 * 1024 * 1024;

export const uploadImageWithSignature = async (
  file: File,
  purpose: "general" | "location" = "general",
): Promise<string> => {
  if (!DEFAULT_ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error("Chỉ hỗ trợ ảnh định dạng JPEG, PNG hoặc WebP.");
  }

  if (file.size > FALLBACK_MAX_IMAGE_SIZE) {
    throw new Error("Dung lượng ảnh vượt quá giới hạn cho phép (10 MB).");
  }

  // Demo without a backend: the preview lasts until the page is reloaded.
  if (isMockModeEnabled()) return URL.createObjectURL(file);

  const { data: signature } = await axiosClient.post<UploadSignatureResponse>(
    "/upload/signature",
    {
      resourceType: "image",
      purpose,
    },
  );

  const allowedTypes = signature.allowedMimeTypes?.length
    ? signature.allowedMimeTypes
    : DEFAULT_ALLOWED_IMAGE_TYPES;
  if (!allowedTypes.includes(file.type)) {
    throw new Error("Chỉ hỗ trợ ảnh định dạng JPEG, PNG hoặc WebP.");
  }

  const maxSize = signature.maxFileSize || FALLBACK_MAX_IMAGE_SIZE;
  if (file.size > maxSize) {
    throw new Error(
      `Dung lượng ảnh vượt quá giới hạn cho phép (${Math.round(maxSize / (1024 * 1024))} MB).`,
    );
  }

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
    throw new Error("Tải ảnh lên thất bại. Vui lòng thử lại.");
  }

  return uploadResult.secure_url;
};

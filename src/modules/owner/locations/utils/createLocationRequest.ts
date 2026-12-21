import type { UploadFile } from "antd";
import type { CreateLocationFormValues, CreateLocationRequest } from "../types";

const ALLOWED_LOCATION_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);
const MAX_LOCATION_IMAGE_SIZE = 10 * 1024 * 1024;

export const getUploadFileList = (
  event: { fileList?: UploadFile[] } | UploadFile[],
) => (Array.isArray(event) ? event : event?.fileList);

export const validateLocationImages = (_: unknown, fileList?: UploadFile[]) => {
  const files = fileList ?? [];

  if (files.length === 0) {
    return Promise.reject(new Error("Vui lòng tải lên ít nhất 1 ảnh."));
  }

  const hasInvalidType = files.some((file: UploadFile) => {
    const nativeFile = file.originFileObj;

    if (!nativeFile) {
      return !file.url;
    }

    return !ALLOWED_LOCATION_IMAGE_MIME_TYPES.has(nativeFile.type);
  });

  if (hasInvalidType) {
    return Promise.reject(new Error("Chỉ hỗ trợ ảnh JPEG, PNG hoặc WebP."));
  }

  const hasOversizedFile = files.some((file: UploadFile) => {
    const nativeFile = file.originFileObj;

    if (!nativeFile) {
      return !file.url;
    }

    return nativeFile.size > MAX_LOCATION_IMAGE_SIZE;
  });

  if (hasOversizedFile) {
    return Promise.reject(new Error("Mỗi ảnh phải có dung lượng tối đa 10MB."));
  }

  return Promise.resolve();
};

export const mapCreateLocationFormToRequest = (
  values: CreateLocationFormValues,
  selectedServiceIds: number[],
): CreateLocationRequest => {
  const mediaFiles = (values.images ?? [])
    .map((file: UploadFile) => file.originFileObj)
    .filter((file): file is NonNullable<typeof file> => Boolean(file));

  return {
    mediaFiles,
    payload: {
      name: values.name,
      description: values.description,
      price: values.price ?? values.nightlyPrice ?? values.hourlyPrice ?? 0,
      priceUnit: values.priceUnit ?? "VND/đêm",
      ...(values.hourlyPrice !== undefined && values.hourlyPrice !== null
        ? { hourlyPrice: values.hourlyPrice }
        : {}),
      ...(values.nightlyPrice !== undefined && values.nightlyPrice !== null
        ? { nightlyPrice: values.nightlyPrice }
        : {}),
      ...(values.minHours !== undefined && values.minHours !== null
        ? { minHours: values.minHours }
        : {}),
      ...(values.bufferMinutes !== undefined && values.bufferMinutes !== null
        ? { bufferMinutes: values.bufferMinutes }
        : {}),
      area: values.area,
      quantity: values.quantity,
      locationTypeId: values.locationTypeId,
      address: {
        fullAddress: values.fullAddress,
        province: values.province,
        district: values.district,
        country: values.country,
        lat: values.lat,
        lng: values.lng,
      },
      services: selectedServiceIds.map((serviceId) => {
        const config = values.serviceConfig?.[String(serviceId)];
        const isFree = config?.isFree ?? true;

        return {
          serviceId,
          isFree,
          price: isFree ? undefined : config?.price,
          priceUnit: config?.priceUnit,
          isActive: true,
        };
      }),
    },
  };
};

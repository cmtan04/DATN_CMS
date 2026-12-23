import type { UploadFile } from "antd";
import { uploadImageWithSignature } from "@shared/services/upload.service";
import type {
  CreateLocationFormValues,
  CreateLocationMediaPayload,
  CreateLocationRequest,
  CreateLocationServicePayload,
  LocationMedia,
  LocationService,
  ServiceCatalogItem,
} from "../types";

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

/** Uploads the new files; the ones already saved keep their address. */
export const uploadLocationMedia = (
  files: UploadFile[],
): Promise<CreateLocationMediaPayload[]> =>
  Promise.all(
    files.map(async (file, index) => ({
      type: file.type === "video" ? ("video" as const) : ("image" as const),
      url: file.originFileObj
        ? await uploadImageWithSignature(file.originFileObj, "location")
        : file.url!,
      displayOrder: index + 1,
    })),
  );

export const toUploadFiles = (media: LocationMedia[]): UploadFile[] =>
  media.map(({ id, type, url }, index) => ({
    uid: `saved-${id}`,
    name: `Ảnh ${index + 1}`,
    status: "done",
    // Older rows say "IMAGE". An image has no type here: antd shows a preview
    // only for a full MIME type, or for none.
    type: type.toLowerCase() === "video" ? "video" : undefined,
    url,
  }));

/**
 * The saved services as form values. They are matched by name; undefined when
 * one is not in the catalog, since saving the rest would remove it.
 */
export const toServiceValues = (
  saved: LocationService[],
  catalog: ServiceCatalogItem[],
):
  | Required<Pick<CreateLocationFormValues, "serviceIds" | "serviceConfig">>
  | undefined => {
  const found = saved.flatMap(({ name, isFree, price, priceUnit }) => {
    const id = catalog.find((service) => service.name === name)?.id;
    return id === undefined ? [] : [{ id, config: { isFree, price, priceUnit } }];
  });
  if (found.length !== saved.length) return undefined;
  return {
    serviceIds: found.map(({ id }) => id),
    serviceConfig: Object.fromEntries(
      found.map(({ id, config }) => [String(id), config]),
    ),
  };
};

export const toServicePayload = ({
  serviceIds = [],
  serviceConfig,
}: Pick<
  CreateLocationFormValues,
  "serviceIds" | "serviceConfig"
>): CreateLocationServicePayload[] =>
  serviceIds.map((serviceId) => {
    const config = serviceConfig?.[String(serviceId)];
    const isFree = config?.isFree ?? true;

    return {
      serviceId,
      isFree,
      price: isFree ? undefined : config?.price,
      priceUnit: isFree ? undefined : config?.priceUnit || undefined,
      isActive: true,
    };
  });

export const mapCreateLocationFormToRequest = (
  values: CreateLocationFormValues,
): CreateLocationRequest => {
  return {
    images: values.images ?? [],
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
      maxGuestCount: values.maxGuestCount,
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
      services: toServicePayload(values),
    },
  };
};

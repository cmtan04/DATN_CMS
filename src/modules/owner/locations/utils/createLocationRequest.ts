import type { UploadFile } from "antd";
import {
  UPLOAD_LIMITS,
  uploadImageWithSignature,
  uploadVideoWithSignature,
} from "@shared/services/upload.service";
import type {
  CreateLocationFormValues,
  CreateLocationMediaPayload,
  CreateLocationRequest,
  CreateLocationServicePayload,
  LocationMedia,
  LocationService,
} from "../types";

const MAX_LOCATION_FILES = 8;
const MB = 1024 * 1024;

/** Locations locked before reasons were saved have none. */
export const NO_LOCK_REASON = "Không có lý do được lưu";

export const getUploadFileList = (
  event: { fileList?: UploadFile[] } | UploadFile[],
) => (Array.isArray(event) ? event : event?.fileList);

/** A picked file has a full MIME type, a saved one only "video" or nothing. */
export const isVideoFile = ({ type }: UploadFile) =>
  Boolean(type?.startsWith("video"));

export const sameFiles = (a: UploadFile[] = [], b: UploadFile[] = []) =>
  a.length === b.length && a.every(({ uid }, index) => uid === b[index].uid);

const problemOf = (files: UploadFile[]): string | undefined => {
  const picked = files.flatMap(({ originFileObj }) => originFileObj ?? []);
  const limitsOf = ({ type }: File) =>
    Object.values(UPLOAD_LIMITS).find(({ types }) => types.includes(type));
  if (!picked.every(limitsOf)) {
    return "Chỉ hỗ trợ ảnh JPEG, PNG, WebP và video MP4, WebM, MOV.";
  }
  const large = picked.find((file) => file.size > limitsOf(file)!.maxSize);
  if (large) {
    const { label, maxSize } = limitsOf(large)!;
    return `"${large.name}" quá lớn: mỗi ${label} tối đa ${maxSize / MB} MB.`;
  }
  if (files.length > MAX_LOCATION_FILES) {
    return `Đang có ${files.length} tệp, tối đa ${MAX_LOCATION_FILES} tệp. Hãy bỏ bớt.`;
  }
  const videos = files.filter(isVideoFile).length;
  if (videos > 1) return "Chỉ được tối đa 1 video.";
  if (files.length === videos) return "Cần ít nhất 1 ảnh.";
};

/** Files left as saved are not sent, so older limits still hold for them. */
export const validateLocationMedia = async (
  files: UploadFile[] = [],
  saved?: UploadFile[],
) => {
  const problem = saved && sameFiles(files, saved) ? undefined : problemOf(files);
  if (problem) throw new Error(problem);
};

/** Uploads the new files; the ones already saved keep their address. */
export const uploadLocationMedia = (
  files: UploadFile[],
): Promise<CreateLocationMediaPayload[]> =>
  Promise.all(
    files.map(async (file, index) => {
      const isVideo = isVideoFile(file);
      const picked = file.originFileObj;
      return {
        type: isVideo ? ("video" as const) : ("image" as const),
        url: !picked
          ? file.url!
          : isVideo
            ? await uploadVideoWithSignature(picked)
            : await uploadImageWithSignature(picked, "location"),
        displayOrder: index + 1,
      };
    }),
  );

export const toUploadFiles = (media: LocationMedia[]): UploadFile[] =>
  media.map(({ id, type, url }, index) => {
    const isVideo = type === "video";
    return {
      uid: `saved-${id}`,
      name: `${isVideo ? "Video" : "Ảnh"} ${index + 1}`,
      status: "done",
      // An image has no type here: antd shows a preview only for a full MIME
      // type, or for none.
      type: isVideo ? "video" : undefined,
      url,
    };
  });

/** The saved services as form values. */
export const toServiceValues = (
  saved: LocationService[],
): Required<Pick<CreateLocationFormValues, "serviceIds" | "serviceConfig">> => ({
  serviceIds: saved.map(({ serviceId }) => serviceId),
  serviceConfig: Object.fromEntries(
    saved.map(({ serviceId, isFree, price, priceUnit, isActive }) => [
      String(serviceId),
      { isFree, price, priceUnit, isActive },
    ]),
  ),
});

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
      isActive: config?.isActive ?? true,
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

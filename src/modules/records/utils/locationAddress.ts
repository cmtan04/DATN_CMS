import type { SelectedPosition } from "../types/createLocation";

export interface ParsedLocationAddress {
  fullAddress: string;
  province: string;
  district: string;
  country: string;
  region: string;
}

const DEFAULT_COUNTRY = "Việt Nam";
const DEFAULT_REGION = "Miền Bắc";

const NORTHERN_PROVINCES = new Set([
  "ha noi",
  "hai phong",
  "tuyen quang", // Bao gồm cả ha giang
  "lao cai", // Bao gồm cả yen bai
  "thai nguyen", // Bao gồm cả bac kan
  "phu tho", // Bao gồm cả vinh phuc, hoa binh
  "bac ninh", // Bao gồm cả bac giang
  "hung yen", // Bao gồm cả thai binh
  "ninh binh", // Bao gồm cả ha nam, nam dinh
  "lai chau",
  "dien bien",
  "son la",
  "lang son",
  "quang ninh",
  "cao bang",
]);

// Khu vực Miền Trung
const CENTRAL_PROVINCES = new Set([
  "hue",
  "da nang", // Bao gồm cả quang nam
  "quang tri", // Bao gồm cả quang binh
  "quang ngai", // Bao gồm cả kon tum
  "gia lai", // Bao gồm cả binh dinh
  "dak lak", // Bao gồm cả phu yen
  "khanh hoa", // Bao gồm cả ninh thuan
  "lam dong", // Bao gồm cả dak nong, binh thuan
  "thanh hoa",
  "nghe an",
  "ha tinh",
]);

// Khu vực Miền Nam
const SOUTHERN_PROVINCES = new Set([
  "ho chi minh", // Bao gồm cả binh duong, ba ria vung tau
  "can tho", // Bao gồm cả soc trang, hau giang
  "dong nai", // Bao gồm cả binh phuoc
  "tay ninh", // Bao gồm cả long an
  "dong thap", // Bao gồm cả tien giang
  "vinh long", // Bao gồm cả ben tre, tra vinh
  "ca mau", // Bao gồm cả bac lieu
  "an giang", // Bao gồm cả kien giang
]);

const normalizeProvinceName = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\b(tinh|thanh pho|tp|tp\.)\b/g, "")
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export const resolveVietnamRegion = (provinceName: string) => {
  const normalizedProvinceName = normalizeProvinceName(provinceName);

  if (NORTHERN_PROVINCES.has(normalizedProvinceName)) {
    return "Miền Bắc";
  }

  if (CENTRAL_PROVINCES.has(normalizedProvinceName)) {
    return "Miền Trung";
  }

  if (SOUTHERN_PROVINCES.has(normalizedProvinceName)) {
    return "Miền Nam";
  }

  return DEFAULT_REGION;
};

const isPostcode = (value: string) =>
  /^\d{4,6}(?:-\d{3,4})?$/.test(value.trim());

const isWardLevelName = (value: string) => {
  const normalizedValue = normalizeProvinceName(value);

  return /^(phuong|xa|thi tran)\b/.test(normalizedValue);
};

export const parseLocationDisplayName = (
  displayName: string,
): ParsedLocationAddress => {
  const parts = displayName
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  const country = parts.at(-1) ?? DEFAULT_COUNTRY;
  const administrativeParts = parts.slice(0, -1);

  while (
    administrativeParts.length > 0 &&
    isPostcode(administrativeParts.at(-1) ?? "")
  ) {
    administrativeParts.pop();
  }

  const fullAddress = [...administrativeParts, country]
    .filter(Boolean)
    .join(", ");
  const province = administrativeParts.at(-1) ?? "";
  const lowerLevelParts = administrativeParts.slice(0, -1);
  const wardLevelPart = lowerLevelParts.findLast(isWardLevelName);
  const district = wardLevelPart ?? lowerLevelParts.at(-1) ?? "";

  return {
    fullAddress,
    province,
    district,
    country,
    region: resolveVietnamRegion(province),
  };
};

export const getCoordinates = (): Promise<SelectedPosition> => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      return reject(new Error("Geolocation không được hỗ trợ"));
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      (error) => reject(new Error(error.message)),
      { enableHighAccuracy: true },
    );
  });
};

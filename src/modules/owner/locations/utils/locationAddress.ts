import type {
  GoongGeocodeResult,
  LocationIQAddress,
  SelectedPosition,
  StructuredAddress,
} from "../types";

// ── Coordinates ─────────────────────────────────────────────────────────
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

// ── Helpers ─────────────────────────────────────────────────────────────

/** Build a deduplicated, comma-separated full address from parts. */
export function buildFullAddress(
  parts: Array<string | undefined | null>,
): string {
  const uniqueParts: string[] = [];
  for (const part of parts) {
    const trimmed = part?.trim() ?? "";
    if (trimmed && !uniqueParts.includes(trimmed)) {
      uniqueParts.push(trimmed);
    }
  }
  return uniqueParts.join(", ");
}

/** Làm sạch và định dạng chuỗi địa chỉ theo thói quen của người Việt Nam (xóa mã bưu điện, gộp số nhà). */
export function cleanVietnameseAddress(text: string): string {
  if (!text) return "";

  // 1. Tách các thành phần theo dấu phẩy
  const rawParts = text
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);

  const cleanedParts: string[] = [];
  const houseNumberRegex = /^(số\s*)?\d+[a-zA-Z]?(\/\d+[a-zA-Z]?)*$/i;
  const postcodeRegex = /^\d{4,6}$/;

  for (let i = 0; i < rawParts.length; i++) {
    const current = rawParts[i];

    // Bỏ qua mã bưu điện 4-6 chữ số (ví dụ: 11120, 11520, 100000)
    if (postcodeRegex.test(current)) {
      continue;
    }

    // Nếu phần hiện tại là số nhà và phần tiếp theo là tên đường/ngõ/phố
    if (
      houseNumberRegex.test(current) &&
      i + 1 < rawParts.length &&
      !postcodeRegex.test(rawParts[i + 1])
    ) {
      const next = rawParts[i + 1];
      cleanedParts.push(`${current} ${next}`);
      i++; // Bỏ qua phần tiếp theo vì đã gộp
      continue;
    }

    cleanedParts.push(current);
  }

  // 2. Loại bỏ các phần trùng lặp liên tiếp nếu có
  const uniqueParts: string[] = [];
  for (const part of cleanedParts) {
    if (part && !uniqueParts.includes(part)) {
      uniqueParts.push(part);
    }
  }

  return uniqueParts.join(", ");
}

// ── Goong address mapping ───────────────────────────────────────────────

/** Map Goong Geocode result to StructuredAddress */
export function mapGoongResultToStructuredAddress(
  result: GoongGeocodeResult,
): StructuredAddress {
  let province = "";
  let district = "";

  if (result.compound) {
    province = result.compound.province || "";
    district = result.compound.district || result.compound.commune || "";
  }

  if (!province || !district) {
    if (result.address_components) {
      for (const comp of result.address_components) {
        if (comp.types?.includes("administrative_area_level_1")) {
          province = comp.long_name;
        } else if (comp.types?.includes("administrative_area_level_2")) {
          district = comp.long_name;
        } else if (
          !district &&
          comp.types?.includes("administrative_area_level_3")
        ) {
          district = comp.long_name;
        }
      }
    }
  }

  return {
    fullAddress: result.formatted_address || result.name || "",
    province,
    district,
    country: "Việt Nam",
  };
}

// ── LocationIQ address mapping ──────────────────────────────

/** Map a LocationIQ address object to a StructuredAddress. */
export function mapLocationIQAddress(
  address: LocationIQAddress,
  displayName?: string,
): StructuredAddress {
  const province = address.state || address.province || address.city || "";
  const district =
    address.suburb ||
    address.city_district ||
    address.county ||
    address.town ||
    address.neighbourhood ||
    "";
  const country = address.country || "Việt Nam";

  // Lấy tên POI nếu có (trường học, hội sở, cơ quan, tòa nhà...)
  const poi =
    address.amenity ||
    address.building ||
    address.office ||
    address.school ||
    address.shop ||
    address.tourism ||
    address.residential ||
    "";

  const streetPart = address.house_number
    ? `${address.house_number} ${address.road || address.village || ""}`.trim()
    : address.road || address.village || "";

  const fullAddress = displayName
    ? cleanVietnameseAddress(displayName)
    : cleanVietnameseAddress(
        buildFullAddress([
          poi && poi !== streetPart ? poi : undefined,
          streetPart,
          district,
          address.city || address.municipality,
          province,
          country,
        ]),
      );

  return {
    fullAddress,
    province,
    district,
    country,
  };
}

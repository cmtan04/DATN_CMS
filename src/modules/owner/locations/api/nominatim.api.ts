import type { LocationSearchResult, SelectedPosition } from "../types";

// ── Structured address returned by reverse geocode ──────────────────────
export interface StructuredAddress {
  fullAddress: string;
  province: string;
  district: string;
  country: string;
}

// ── Photon (search only) ────────────────────────────────────────────────
interface PhotonFeatureProperties {
  name?: string;
  housenumber?: string;
  street?: string;
  district?: string;
  locality?: string;
  county?: string;
  city?: string;
  state?: string;
  country?: string;
  osm_id?: number;
}

interface PhotonFeature {
  type: string;
  geometry: {
    type: string;
    coordinates: [number, number]; // [lng, lat]
  };
  properties: PhotonFeatureProperties;
}

interface PhotonResponse {
  features?: PhotonFeature[];
}

// ── Nominatim ───────────────────────────────────────────────────────────
interface NominatimAddress {
  house_number?: string;
  road?: string;
  neighbourhood?: string;
  suburb?: string;
  city_district?: string;
  village?: string;
  town?: string;
  city?: string;
  municipality?: string;
  county?: string;
  state?: string;
  province?: string;
  country?: string;
  country_code?: string;
  postcode?: string;
}

interface NominatimReverseResponse {
  display_name?: string;
  address?: NominatimAddress;
}

interface NominatimSearchItem {
  display_name?: string;
  lat?: string;
  lon?: string;
  osm_id?: number;
  place_id?: number;
}

// ── Vietnamese name normalization ───────────────────────────────────────
const VIETNAM_NAME_MAP: Record<string, string> = {
  Haïphong: "Hải Phòng",
  Haiphong: "Hải Phòng",
  "Viêt Nam": "Việt Nam",
  "Viet Nam": "Việt Nam",
  Hanoï: "Hà Nội",
  Hanoi: "Hà Nội",
  Saïgon: "Thành phố Hồ Chí Minh",
  Saigon: "Thành phố Hồ Chí Minh",
  "Ho Chi Minh City": "Thành phố Hồ Chí Minh",
  "Ho Chi Minh": "Thành phố Hồ Chí Minh",
  Danang: "Đà Nẵng",
  "Da Nang": "Đà Nẵng",
  Cantho: "Cần Thơ",
  "Can Tho": "Cần Thơ",
};

function normalizeVietnameseNames(text: string): string {
  let result = text;
  for (const [raw, fixed] of Object.entries(VIETNAM_NAME_MAP)) {
    result = result.replace(new RegExp(raw, "gi"), fixed);
  }
  return result;
}

// ── Helpers ─────────────────────────────────────────────────────────────

/** Build a deduplicated, comma-separated full address from parts. */
function buildFullAddress(parts: (string | undefined)[]): string {
  const uniqueParts: string[] = [];
  for (const part of parts) {
    if (part && !uniqueParts.includes(part)) {
      uniqueParts.push(part);
    }
  }
  return uniqueParts.join(", ");
}

/** Map a Nominatim address object to a StructuredAddress. */
function mapNominatimAddress(
  address: NominatimAddress,
  displayName?: string,
): StructuredAddress {
  const province = address.state || address.province || address.city || "";
  const district =
    address.suburb ||
    address.city_district ||
    address.town ||
    address.neighbourhood ||
    "";
  const country = address.country || "";

  const streetPart = address.house_number
    ? `${address.house_number} ${address.road || address.village || ""}`.trim()
    : address.road || address.village || "";

  const fullAddress =
    buildFullAddress([
      streetPart,
      district,
      address.city || address.municipality,
      province,
      country,
    ]) ||
    displayName ||
    "";

  const isVietnam = address.country_code === "vn";

  return {
    fullAddress: isVietnam
      ? normalizeVietnameseNames(fullAddress)
      : fullAddress,
    province: isVietnam ? normalizeVietnameseNames(province) : province,
    district: isVietnam ? normalizeVietnameseNames(district) : district,
    country: isVietnam ? normalizeVietnameseNames(country) : country,
  };
}

/** Format a Photon feature into a display name string (search results only). */
function formatPhotonDisplayName(properties: PhotonFeatureProperties): string {
  const streetPart = properties.housenumber
    ? `${properties.housenumber} ${properties.street || ""}`.trim()
    : properties.street;

  return buildFullAddress([
    properties.name,
    streetPart && streetPart !== properties.name ? streetPart : undefined,
    properties.locality,
    properties.city || properties.state,
    properties.country,
  ]);
}

// ── API ─────────────────────────────────────────────────────────────────
export const nominatimApi = {
  /**
   * Reverse geocode a position into a structured address using Nominatim.
   * Returns structured fields (province, district, country, fullAddress).
   */
  async reverseGeocode(
    position: SelectedPosition,
    signal: AbortSignal,
  ): Promise<StructuredAddress> {
    const url = new URL("https://nominatim.openstreetmap.org/reverse");
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("accept-language", "vi");
    url.searchParams.set("layer", "address");
    url.searchParams.set("lat", String(position.lat));
    url.searchParams.set("lon", String(position.lng));

    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal,
    });

    if (!response.ok) {
      throw new Error("Reverse geocoding failed.");
    }

    const result = (await response.json()) as NominatimReverseResponse;

    if (!result.address) {
      throw new Error("Reverse geocoding response is missing address details.");
    }

    return mapNominatimAddress(result.address, result.display_name);
  },

  /**
   * Search for locations by keyword.
   * Uses Photon (komoot) as primary, Nominatim as fallback.
   */
  async search(
    keyword: string,
    signal: AbortSignal,
  ): Promise<LocationSearchResult[]> {
    // 1. Thử gọi Photon Geocoding API trước (không bị các nhà mạng Việt Nam chặn)
    try {
      const photonUrl = new URL("https://photon.komoot.io/api/");
      photonUrl.searchParams.set("q", keyword);
      photonUrl.searchParams.set("limit", "8");

      const response = await fetch(photonUrl, {
        headers: { Accept: "application/json" },
        signal,
      });

      if (response.ok) {
        const result = (await response.json()) as PhotonResponse;
        if (result.features && result.features.length > 0) {
          return result.features
            .map((feature, index) => {
              const [lng, lat] = feature.geometry.coordinates;
              const displayName = formatPhotonDisplayName(feature.properties);

              if (!displayName || Number.isNaN(lat) || Number.isNaN(lng)) {
                return undefined;
              }

              return {
                id: String(feature.properties.osm_id ?? `photon-${index}`),
                displayName,
                position: { lat, lng },
              };
            })
            .filter((item): item is LocationSearchResult => Boolean(item));
        }
      }
    } catch {
      // Bỏ qua lỗi và thử fallback sang Nominatim
    }

    // 2. Fallback sang Nominatim API
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("accept-language", "vi");
    url.searchParams.set("limit", "8");
    url.searchParams.set("q", keyword);

    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal,
    });

    if (!response.ok) {
      throw new Error("Location search failed.");
    }

    const results = (await response.json()) as NominatimSearchItem[];

    return results
      .map((item, index) => {
        const lat = Number(item.lat);
        const lng = Number(item.lon);

        if (!item.display_name || Number.isNaN(lat) || Number.isNaN(lng)) {
          return undefined;
        }

        return {
          id: String(
            item.place_id ?? item.osm_id ?? `${item.display_name}-${index}`,
          ),
          displayName: normalizeVietnameseNames(item.display_name),
          position: { lat, lng },
        };
      })
      .filter((item): item is LocationSearchResult => Boolean(item));
  },
};

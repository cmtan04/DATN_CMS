export const LOCATION_ENDPOINTS = {
  LIST_LOCATIONS: "owner/location",
  LOCATION_TYPES: "locations/location-types",
  CREATE_LOCATION: "owner/location",
  UPDATE_LOCATION: (id: string | number) => `owner/location/${id}`,
} as const;

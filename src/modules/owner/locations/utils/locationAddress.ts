import type { SelectedPosition } from "../types";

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

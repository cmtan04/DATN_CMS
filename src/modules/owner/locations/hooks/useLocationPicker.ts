import type { FormInstance } from "antd";
import { useCallback, useEffect, useRef, useState } from "react";
import type {
  CreateLocationFormValues,
  LocationSearchResult,
  SelectedPosition,
} from "../types";
import { mapApi } from "../api";
import { getCoordinates } from "../utils/locationAddress";

interface UseLocationPickerParams {
  form: FormInstance<CreateLocationFormValues>;
  open: boolean;
  isLocationStepActive: boolean;
  initialPosition?: SelectedPosition | null;
}

const DEFAULT_LOCATION: SelectedPosition = {
  lat: 10.762622,
  lng: 106.660172,
};

export const useLocationPicker = ({
  form,
  open,
  isLocationStepActive,
  initialPosition,
}: UseLocationPickerParams) => {
  const [selectedPosition, setSelectedPosition] =
    useState<SelectedPosition | null>(null);

  const [locationSearchKeyword, setLocationSearchKeyword] = useState("");
  const [locationSearchResults, setLocationSearchResults] = useState<
    LocationSearchResult[]
  >([]);
  const [isSearchingLocation, setIsSearchingLocation] = useState(false);

  const [isResolvingAddress, setIsResolvingAddress] = useState(false);
  const [locationError, setLocationError] = useState<string>();

  const abortControllerRef = useRef<AbortController | null>(null);
  const searchAbortControllerRef = useRef<AbortController | null>(null);
  const hasRequestedCurrentLocationRef = useRef(false);
  const locationRequestIdRef = useRef(0);

  const resetLocationState = useCallback(() => {
    abortControllerRef.current?.abort();
    searchAbortControllerRef.current?.abort();

    locationRequestIdRef.current += 1;
    hasRequestedCurrentLocationRef.current = false;

    setSelectedPosition(null);
    setLocationSearchKeyword("");
    setLocationSearchResults([]);
    setIsSearchingLocation(false);
    setIsResolvingAddress(false);
    setLocationError(undefined);
  }, []);

  const handleLocationSearchKeywordChange = useCallback((keyword?: string) => {
    const nextKeyword = typeof keyword === "string" ? keyword : "";

    setLocationSearchKeyword(nextKeyword);

    if (nextKeyword.trim().length < 2) {
      searchAbortControllerRef.current?.abort();
      setLocationSearchResults([]);
      setIsSearchingLocation(false);
    }
  }, []);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      searchAbortControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!open) {
      searchAbortControllerRef.current?.abort();
      return;
    }

    const trimmedKeyword = locationSearchKeyword.trim();

    if (trimmedKeyword.length < 2) {
      return;
    }

    const timeoutId = window.setTimeout(async () => {
      searchAbortControllerRef.current?.abort();
      const abortController = new AbortController();

      searchAbortControllerRef.current = abortController;
      setIsSearchingLocation(true);

      try {
        const results = await mapApi.search(
          trimmedKeyword,
          abortController.signal,
        );

        setLocationSearchResults(results);
      } catch {
        if (!abortController.signal.aborted) {
          setLocationSearchResults([]);
        }
      } finally {
        if (!abortController.signal.aborted) {
          setIsSearchingLocation(false);
        }
      }
    }, 450);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [locationSearchKeyword, open]);

  const handleLocationSelect = useCallback(
    async (position: SelectedPosition) => {
      locationRequestIdRef.current += 1;
      abortControllerRef.current?.abort();
      const abortController = new AbortController();

      abortControllerRef.current = abortController;
      setSelectedPosition(position);
      setLocationError(undefined);
      setIsResolvingAddress(true);

      form.setFieldsValue({
        fullAddress: "",
        province: "",
        district: "",
        country: "",
        lat: position.lat,
        lng: position.lng,
      });

      try {
        const structuredAddress = await mapApi.reverseGeocode(
          position,
          abortController.signal,
        );

        form.setFieldsValue({
          fullAddress: structuredAddress.fullAddress,
          province: structuredAddress.province,
          district: structuredAddress.district,
          country: structuredAddress.country,
        });
      } catch {
        if (abortController.signal.aborted) {
          return;
        }

        setLocationError(
          "Không lấy được địa chỉ từ bản đồ. Vui lòng chọn lại vị trí.",
        );
      } finally {
        if (!abortController.signal.aborted) {
          setIsResolvingAddress(false);
        }
      }
    },
    [form],
  );

  useEffect(() => {
    if (!open || !initialPosition) {
      return;
    }

    hasRequestedCurrentLocationRef.current = true;
  }, [initialPosition, open]);

  useEffect(() => {
    if (
      !open ||
      !isLocationStepActive ||
      hasRequestedCurrentLocationRef.current
    ) {
      return;
    }

    hasRequestedCurrentLocationRef.current = true;
    const requestId = ++locationRequestIdRef.current;

    void getCoordinates()
      .catch(() => DEFAULT_LOCATION)
      .then((position) => {
        if (locationRequestIdRef.current !== requestId) {
          return;
        }

        return handleLocationSelect(position);
      });
  }, [handleLocationSelect, isLocationStepActive, open]);

  const handleLocationSearchSelect = useCallback(
    (value: string) => {
      const selectedLocation = locationSearchResults.find(
        (result) => result.id === value,
      );

      if (!selectedLocation) {
        return;
      }

      setLocationSearchKeyword(selectedLocation.displayName);
      void handleLocationSelect(selectedLocation.position);
    },
    [handleLocationSelect, locationSearchResults],
  );

  return {
    selectedPosition: selectedPosition ?? initialPosition ?? DEFAULT_LOCATION,
    locationSearchKeyword,
    locationSearchResults,
    isSearchingLocation,
    isResolvingAddress,
    locationError,
    setLocationSearchKeyword: handleLocationSearchKeywordChange,
    handleLocationSelect,
    handleLocationSearchSelect,
    resetLocationState,
  };
};

import { Form } from "antd";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { LocationRecord, LocationTypeResponse } from "@shared/types";
import { nightlyPriceOf } from "@shared/utils";
import type {
  CreateLocationFormValues,
  RentalMode,
  SelectedPosition,
  UpdateLocationPayload,
} from "../types/createLocation";
import {
  mapCreateLocationFormToRequest,
  toServicePayload,
  toServiceValues,
  toUploadFiles,
} from "../utils/createLocationRequest";
import {
  useCreateLocation,
  useLocationDetail,
  useLocationServices,
  useLocationTypes,
  useUpdateLocation,
} from "./useLocationQueries";
import { useLocationPicker } from "./useLocationPicker";

interface UseCreateLocationWorkflowParams {
  open: boolean;
  record?: LocationRecord | null;
  onClose: () => void;
}

const getStepFields = (
  step: number,
  rentalMode: RentalMode,
): (keyof CreateLocationFormValues)[] => {
  if (step === 0) {
    const fields: (keyof CreateLocationFormValues)[] = [
      "name",
      "locationTypeId",
      "rentalMode",
      "area",
      "maxGuestCount",
      "quantity",
    ];
    if (rentalMode === "NIGHTLY" || rentalMode === "BOTH") {
      fields.push("nightlyPrice");
    }
    if (rentalMode === "HOURLY" || rentalMode === "BOTH") {
      fields.push("hourlyPrice");
    }
    return fields;
  }
  if (step === 1) {
    return ["fullAddress", "province", "district", "country", "lat", "lng"];
  }
  return ["images"];
};

/**
 * The types that may be chosen. A location keeps its own type after an admin
 * turned that type off; no other location can take it.
 */
export const offeredTypes = (
  types: LocationTypeResponse[],
  currentTypeId?: number,
): LocationTypeResponse[] =>
  types
    .filter(({ id, isActive }) => isActive !== false || id === currentTypeId)
    .map((type) =>
      type.isActive === false
        ? { ...type, name: `${type.name} (đã ngừng)` }
        : type,
    );

const inferRentalMode = (record: LocationRecord): RentalMode => {
  const hasHourly = Boolean(record.hourlyPrice && record.hourlyPrice > 0);
  const hasNightly = Number(nightlyPriceOf(record)) > 0;
  if (hasHourly && hasNightly) return "BOTH";
  if (hasHourly) return "HOURLY";
  return "NIGHTLY";
};

export const CREATE_LOCATION_INITIAL_VALUES: Partial<CreateLocationFormValues> = {
  rentalMode: "NIGHTLY",
  country: "Việt Nam",
  priceUnit: "VND/đêm",
  minHours: 1,
  bufferMinutes: 0,
  quantity: 1,
};

export const useCreateLocationWorkflow = ({
  open,
  record,
  onClose,
}: UseCreateLocationWorkflowParams) => {
  const [form] = Form.useForm<CreateLocationFormValues>();
  const [currentStep, setCurrentStep] = useState(0);
  const isEditMode = Boolean(record);

  const locationTypesQuery = useLocationTypes(open);
  const locationServicesQuery = useLocationServices(open);
  const detailQuery = useLocationDetail(record?.id, open);
  const createLocation = useCreateLocation();
  const updateLocation = useUpdateLocation();

  const selectedTypeId = Form.useWatch("locationTypeId", form);
  const selectedLocationType = useMemo(
    () =>
      locationTypesQuery.data?.find(
        (locType) => locType.id === selectedTypeId,
      ),
    [locationTypesQuery.data, selectedTypeId],
  );

  // Nothing else enforces the limit, so a location may already have more rooms.
  // Its number is the owner's to change, not something to correct on the way.
  const isSingleRoom =
    selectedLocationType?.canHaveMultiRoom === false &&
    !(record?.locationTypeId === selectedTypeId && (record?.quantity ?? 1) > 1);

  /** What is saved now; undefined until both answers are in. */
  const savedExtras = useMemo(() => {
    if (!record || !detailQuery.data || !locationServicesQuery.data) return;
    const services = toServiceValues(
      detailQuery.data.services,
      locationServicesQuery.data,
    );
    return (
      services && { images: toUploadFiles(detailQuery.data.media), ...services }
    );
  }, [detailQuery.data, locationServicesQuery.data, record]);

  const initialPosition = useMemo<SelectedPosition | null>(() => {
    if (record?.address?.lat != null && record?.address?.lng != null) {
      return { lat: record.address.lat, lng: record.address.lng };
    }
    return null;
  }, [record]);

  const locationPicker = useLocationPicker({
    form,
    open,
    isLocationStepActive: currentStep === 1,
    initialPosition,
  });
  const resetLocationState = locationPicker.resetLocationState;

  useEffect(() => {
    if (!open) {
      return;
    }

    if (record) {
      const rentalMode = inferRentalMode(record);
      form.setFieldsValue({
        name: record.title,
        description: record.description ?? "",
        locationTypeId: record.locationTypeId,
        rentalMode,
        price: record.amount ?? 1,
        priceUnit:
          rentalMode === "HOURLY" ? "VND/giờ" : (record.priceUnit ?? "VND/đêm"),
        hourlyPrice: record.hourlyPrice ?? undefined,
        nightlyPrice: nightlyPriceOf(record),
        minHours: record.minHours ?? 1,
        bufferMinutes: record.bufferMinutes ?? 0,
        area: record.area ?? undefined,
        maxGuestCount: record.maxGuestCount,
        quantity: record.quantity ?? 1,
        fullAddress: record.address?.fullAddress ?? "",
        province: record.address?.province ?? "",
        district: record.address?.district ?? "",
        country: record.address?.country ?? "Việt Nam",
        lat: record.address?.lat,
        lng: record.address?.lng,
      });
    } else {
      form.resetFields();
      form.setFieldsValue(CREATE_LOCATION_INITIAL_VALUES);
      resetLocationState();
    }
  }, [form, open, record, resetLocationState]);

  // Once per opening: a later refetch must not undo what was changed.
  const extrasFilled = useRef(false);
  useEffect(() => {
    if (!open) {
      extrasFilled.current = false;
    } else if (savedExtras && !extrasFilled.current) {
      extrasFilled.current = true;
      form.setFieldsValue(savedExtras);
    }
  }, [form, open, savedExtras]);

  useEffect(() => {
    if (isSingleRoom) form.setFieldValue("quantity", 1);
  }, [form, isSingleRoom]);

  const reset = useCallback(() => {
    form.resetFields();
    resetLocationState();
    setCurrentStep(0);
  }, [form, resetLocationState]);

  const isSubmitting = createLocation.isPending || updateLocation.isPending;
  const close = useCallback(() => {
    // The save goes on anyway, and would clear the form opened next.
    if (isSubmitting) return;
    reset();
    onClose();
  }, [isSubmitting, onClose, reset]);

  const next = useCallback(async () => {
    try {
      const mode = (form.getFieldValue("rentalMode") as RentalMode) ?? "NIGHTLY";
      await form.validateFields(getStepFields(currentStep, mode));
      setCurrentStep((step) => Math.min(step + 1, 2));
    } catch {
      // AntD Form displays field-level validation messages.
    }
  }, [currentStep, form]);

  /** Only the step on screen can be checked, so check it before leaving. */
  const goToStep = useCallback(
    async (step: number) => {
      try {
        const values = form.getFieldsValue(true) as CreateLocationFormValues;
        if (record && currentStep === 0) {
          await form.validateFields(getStepFields(0, values.rentalMode));
        }
        if (record && currentStep === 2) {
          await form.validateFields([
            // A location saved without images may stay without.
            ...(values.images?.length || savedExtras?.images.length
              ? ["images" as const]
              : []),
            ...(values.serviceIds ?? []).map(
              (id) => ["serviceConfig", String(id), "price"] as const,
            ),
          ] as Parameters<typeof form.validateFields>[0]);
        }
        setCurrentStep(step);
      } catch {
        // AntD Form displays field-level validation messages.
      }
    },
    [currentStep, form, record, savedExtras],
  );

  const back = useCallback(
    () => goToStep(Math.max(currentStep - 1, 0)),
    [currentStep, goToStep],
  );

  const submit = useCallback(
    async (values: CreateLocationFormValues) => {
      try {
        const allValues = {
          ...form.getFieldsValue(true),
          ...values,
        } as CreateLocationFormValues;
        const rentalMode: RentalMode = allValues.rentalMode ?? "NIGHTLY";
        const nightlyPrice =
          rentalMode === "NIGHTLY" || rentalMode === "BOTH"
            ? allValues.nightlyPrice
            : undefined;
        const hourlyPrice =
          rentalMode === "HOURLY" || rentalMode === "BOTH"
            ? allValues.hourlyPrice
            : undefined;
        const derivedPrice =
          rentalMode === "HOURLY"
            ? (hourlyPrice ?? 0)
            : (nightlyPrice ?? allValues.price ?? 0);
        const derivedPriceUnit =
          rentalMode === "HOURLY" ? "VND/giờ" : "VND/đêm";

        const normalizedValues: CreateLocationFormValues = {
          ...allValues,
          rentalMode,
          price: derivedPrice,
          priceUnit: derivedPriceUnit,
          nightlyPrice,
          hourlyPrice,
          quantity: isSingleRoom ? 1 : allValues.quantity,
        };

        if (record) {
          const services = toServicePayload(allValues);
          const servicesChanged =
            savedExtras &&
            JSON.stringify(services) !==
              JSON.stringify(toServicePayload(savedExtras));
          const uids = (files: { uid: string }[] = []) =>
            files.map(({ uid }) => uid).join();
          const imagesChanged =
            savedExtras && uids(allValues.images) !== uids(savedExtras.images);
          const payload: UpdateLocationPayload = {
            name: (normalizedValues.name ?? record.title).trim(),
            description: normalizedValues.description?.trim()
              ? normalizedValues.description.trim()
              : null,
            price: derivedPrice,
            priceUnit: derivedPriceUnit,
            hourlyPrice:
              rentalMode === "HOURLY" || rentalMode === "BOTH"
                ? (hourlyPrice ?? null)
                : null,
            nightlyPrice:
              rentalMode === "NIGHTLY" || rentalMode === "BOTH"
                ? (nightlyPrice ?? null)
                : null,
            minHours:
              rentalMode === "HOURLY" || rentalMode === "BOTH"
                ? (normalizedValues.minHours ?? 1)
                : 1,
            bufferMinutes: normalizedValues.bufferMinutes ?? 0,
            area: normalizedValues.area,
            maxGuestCount: normalizedValues.maxGuestCount,
            quantity: normalizedValues.quantity,
            locationTypeId: normalizedValues.locationTypeId,
            ...(normalizedValues.fullAddress &&
            normalizedValues.lat != null &&
            normalizedValues.lng != null
              ? {
                  address: {
                    fullAddress: normalizedValues.fullAddress,
                    province: normalizedValues.province,
                    district: normalizedValues.district,
                    country: normalizedValues.country,
                    lat: normalizedValues.lat,
                    lng: normalizedValues.lng,
                  },
                }
              : {}),
            ...(servicesChanged ? { services } : {}),
          };

          await updateLocation.mutateAsync({
            id: record.id,
            payload,
            ...(imagesChanged ? { images: allValues.images } : {}),
          });
        } else {
          await createLocation.mutateAsync(
            mapCreateLocationFormToRequest(normalizedValues),
          );
        }

        reset();
        onClose();
      } catch {
        // The mutation displays the error; keep the draft available for correction and retry.
      }
    },
    [
      createLocation,
      form,
      isSingleRoom,
      onClose,
      record,
      reset,
      savedExtras,
      updateLocation,
    ],
  );

  const saveEdit = useCallback(async () => {
    try {
      const mode = (form.getFieldValue("rentalMode") as RentalMode) ?? "NIGHTLY";
      await form.validateFields(getStepFields(currentStep, mode));
      await submit(form.getFieldsValue(true) as CreateLocationFormValues);
    } catch {
      // AntD Form displays field-level validation messages.
    }
  }, [currentStep, form, submit]);

  return {
    form,
    isEditMode,
    currentStep,
    goToStep,
    locationTypes: offeredTypes(
      locationTypesQuery.data ?? [],
      record?.locationTypeId,
    ),
    services: (locationServicesQuery.data ?? []).filter(
      ({ isActive }) => isActive !== false,
    ),
    selectedLocationType,
    isSingleRoom,
    /** Why images and services cannot be edited, or undefined when they can. */
    extrasProblem:
      !record || savedExtras
        ? undefined
        : record.status !== "active"
          ? "Bật hoạt động địa điểm để sửa ảnh và dịch vụ. Các thông tin khác vẫn sửa được."
          : detailQuery.isError ||
              locationServicesQuery.isError ||
              (detailQuery.data && locationServicesQuery.data)
            ? "Không tải được ảnh và dịch vụ đang lưu. Đóng và mở lại để thử lại."
            : "Đang tải ảnh và dịch vụ đang lưu...",
    isLoadingOptions:
      locationTypesQuery.isLoading || locationServicesQuery.isLoading,
    isSubmitting,
    locationPicker,
    next,
    back,
    close,
    submit,
    saveEdit,
  };
};

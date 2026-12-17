import { Form } from "antd";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { CreateLocationFormValues } from "../types/createLocation";
import { mapCreateLocationFormToRequest } from "../utils/createLocationRequest";
import { useCreateLocationServicePicker } from "./useCreateLocationServicePicker";
import {
  useCreateLocation,
  useCreateLocationService,
  useLocationServices,
  useLocationTypes,
} from "./useLocationQueries";
import { useLocationPicker } from "./useLocationPicker";

interface UseCreateLocationWorkflowParams {
  open: boolean;
  onClose: () => void;
}

const STEP_FIELDS: (keyof CreateLocationFormValues)[][] = [
  ["name", "locationTypeId", "price", "priceUnit", "area", "quantity"],
  ["fullAddress", "province", "district", "country", "lat", "lng"],
  ["images"],
];

export const CREATE_LOCATION_INITIAL_VALUES: Partial<CreateLocationFormValues> = {
  country: "Việt Nam",
  priceUnit: "VND/đêm",
  minHours: 1,
  bufferMinutes: 0,
  quantity: 1,
};

export const useCreateLocationWorkflow = ({
  open,
  onClose,
}: UseCreateLocationWorkflowParams) => {
  const [form] = Form.useForm<CreateLocationFormValues>();
  const [currentStep, setCurrentStep] = useState(0);
  const locationTypesQuery = useLocationTypes(open);
  const locationServicesQuery = useLocationServices(open);
  const createLocation = useCreateLocation();
  const createLocationService = useCreateLocationService();
  const selectedTypeId = Form.useWatch("locationTypeId", form);
  const selectedLocationType = useMemo(
    () =>
      locationTypesQuery.data?.find(
        (locType) => locType.id === selectedTypeId,
      ),
    [locationTypesQuery.data, selectedTypeId],
  );

  const locationPicker = useLocationPicker({
    form,
    open,
    isLocationStepActive: currentStep === 1,
  });
  const servicePicker = useCreateLocationServicePicker({
    form,
    onCreateService: (name: string) => createLocationService.mutateAsync(name),
  });
  const resetLocationState = locationPicker.resetLocationState;
  const resetServiceState = servicePicker.resetServiceState;

  useEffect(() => {
    if (selectedLocationType?.canHaveMultiLocation == 0) {
      form.setFieldValue("quantity", 1);
    }
  }, [form, selectedLocationType]);

  const reset = useCallback(() => {
    form.resetFields();
    resetLocationState();
    resetServiceState();
    setCurrentStep(0);
  }, [form, resetLocationState, resetServiceState]);

  const close = useCallback(() => {
    reset();
    onClose();
  }, [onClose, reset]);

  const next = useCallback(async () => {
    try {
      await form.validateFields(STEP_FIELDS[currentStep]);
      setCurrentStep((step) => Math.min(step + 1, STEP_FIELDS.length - 1));
    } catch {
      // AntD Form displays field-level validation messages.
    }
  }, [currentStep, form]);

  const back = useCallback(() => {
    setCurrentStep((step) => Math.max(step - 1, 0));
  }, []);

  const submit = useCallback(
    async (values: CreateLocationFormValues) => {
      try {
        const normalizedValues =
          selectedLocationType?.canHaveMultiLocation == 0
            ? { ...values, quantity: 1 }
            : values;

        await createLocation.mutateAsync(
          mapCreateLocationFormToRequest(
            normalizedValues,
            values.serviceIds ?? [],
          ),
        );
        reset();
        onClose();
      } catch {
        // The mutation displays the error; keep the draft available for correction and retry.
      }
    },
    [createLocation, onClose, reset, selectedLocationType],
  );

  return {
    form,
    currentStep,
    locationTypes: locationTypesQuery.data ?? [],
    services: locationServicesQuery.data ?? [],
    selectedLocationType,
    isLoadingOptions:
      locationTypesQuery.isLoading || locationServicesQuery.isLoading,
    isSubmitting: createLocation.isPending,
    isCreatingService: createLocationService.isPending,
    locationPicker,
    servicePicker,
    next,
    back,
    close,
    submit,
  };
};

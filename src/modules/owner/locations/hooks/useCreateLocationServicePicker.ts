import type { FormInstance } from "antd";
import { useCallback, useRef, useState } from "react";
import type { CreateLocationFormValues, ServiceCatalogItem } from "../types";

interface UseCreateLocationServicePickerParams {
  form: FormInstance<CreateLocationFormValues>;
  onCreateService: (name: string) => Promise<ServiceCatalogItem>;
}

export const useCreateLocationServicePicker = ({
  form,
  onCreateService,
}: UseCreateLocationServicePickerParams) => {
  const [newServiceName, setNewServiceName] = useState("");
  const isCreatingRef = useRef(false);
  const resetServiceState = useCallback(() => setNewServiceName(""), []);

  const handleCreateService = useCallback(async () => {
    const trimmedName = newServiceName.trim();

    if (!trimmedName || isCreatingRef.current) {
      return;
    }

    isCreatingRef.current = true;

    try {
      const createdService = await onCreateService(trimmedName);
      const currentServiceIds = form.getFieldValue("serviceIds") ?? [];

      form.setFieldValue(
        "serviceIds",
        Array.from(new Set([...currentServiceIds, createdService.id])),
      );
      setNewServiceName("");
    } catch {
      // The mutation displays the user-facing error and the entered name remains available to retry.
    } finally {
      isCreatingRef.current = false;
    }
  }, [form, newServiceName, onCreateService]);

  return {
    newServiceName,
    setNewServiceName,
    handleCreateService,
    resetServiceState,
  };
};

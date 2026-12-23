import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import { App, type UploadFile } from "antd";
import type { ReactNode } from "react";
import { expect, it, vi } from "vitest";
import * as uploads from "@shared/services/upload.service";
import { locationsApi } from "../api";
import type { CreateLocationFormValues } from "../types";
import { mapCreateLocationFormToRequest } from "../utils";
import { useCreateLocation } from "./useLocationQueries";

it("creates a location with its guests and uploaded images", async () => {
  vi.spyOn(uploads, "uploadImageWithSignature").mockImplementation(
    async ({ name }) => `https://img.test/${name}`,
  );
  const create = vi
    .spyOn(locationsApi, "createLocation")
    .mockResolvedValue({} as never);
  const image = (name: string) =>
    ({
      uid: name,
      name,
      originFileObj: new File(["x"], name, { type: "image/png" }),
    }) as unknown as UploadFile;
  const { result } = renderHook(() => useCreateLocation(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={new QueryClient()}>
        <App>{children}</App>
      </QueryClientProvider>
    ),
  });

  await result.current.mutateAsync(
    mapCreateLocationFormToRequest(
      { name: "Nhà A", maxGuestCount: 4, images: [image("a.png"), image("b.png")] } as CreateLocationFormValues,
    ),
  );
  expect(create).toHaveBeenCalledWith(
    expect.objectContaining({
      maxGuestCount: 4,
      media: [
        { type: "image", url: "https://img.test/a.png", displayOrder: 1 },
        { type: "image", url: "https://img.test/b.png", displayOrder: 2 },
      ],
    }),
  );
});

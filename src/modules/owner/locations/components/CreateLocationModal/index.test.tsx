import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { App as AntdApp } from "antd";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LocationRecord } from "@shared/types";
import * as uploads from "@shared/services/upload.service";
import { locationsApi } from "../../api";
import { CreateLocationModal } from "./index";

const record: LocationRecord = {
  id: "5",
  title: "Phòng họp",
  subtitle: "",
  owner: "",
  status: "active",
  amount: 150000,
  hourlyPrice: 150000,
  nightlyPrice: null,
  minHours: 1,
  area: 20,
  quantity: 1,
  maxGuestCount: 8,
  locationTypeId: 1,
  date: "2026-12-01T00:00:00.000Z",
};

const renderModal = (changes: Partial<LocationRecord> = {}) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AntdApp>
        <CreateLocationModal
          open
          record={{ ...record, ...changes }}
          onClose={vi.fn()}
        />
      </AntdApp>
    </QueryClientProvider>,
  );

const nightly = () =>
  screen.findByLabelText<HTMLInputElement>("Đơn giá theo đêm (VND)");

describe("CreateLocationModal, editing prices", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(locationsApi, "getLocationTypes").mockResolvedValue([
      { id: 1, name: "Phòng họp" },
    ] as never);
    vi.spyOn(locationsApi, "getServices").mockResolvedValue([]);
    vi.spyOn(locationsApi, "getLocationDetail").mockResolvedValue({
      media: [],
      services: [],
    } as never);
  });

  it("keeps an hourly-only place hourly-only when saved untouched", async () => {
    const update = vi
      .spyOn(locationsApi, "updateLocation")
      .mockResolvedValue({} as never);
    renderModal();
    expect(await nightly()).toBeDisabled();
    expect(await nightly()).toHaveValue("");

    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
    await waitFor(() => expect(update).toHaveBeenCalled());
    expect(update.mock.calls[0]).toContainEqual(
      expect.objectContaining({
        price: 150000,
        hourlyPrice: 150000,
        nightlyPrice: null,
      }),
    );
  });

  it("still offers the old single price as the nightly price", async () => {
    renderModal({ amount: 800000, hourlyPrice: null });
    expect(await nightly()).toBeEnabled();
    expect((await nightly()).value.replace(/\D/g, "")).toBe("800000");
  });
});

describe("CreateLocationModal, what the API needs", () => {
  const media = [
    { id: 1, type: "IMAGE", url: "https://img.test/1.jpg", displayOrder: 1 },
    { id: 2, type: "video", url: "https://img.test/2.mp4", displayOrder: 2 },
  ];
  let update: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(locationsApi, "getLocationTypes").mockResolvedValue([
      { id: 1, name: "Phòng họp", code: "ROOM", canHaveMultiRoom: true },
      { id: 2, name: "Villa", code: "VILLA", canHaveMultiRoom: false },
    ]);
    vi.spyOn(locationsApi, "getServices").mockResolvedValue([
      { id: 7, name: "Wi-Fi" },
      { id: 8, name: "Bữa sáng" },
    ]);
    vi.spyOn(locationsApi, "getLocationDetail").mockResolvedValue({
      media,
      services: [
        { serviceId: 8, name: "Bữa sáng", isFree: false, price: 50000, priceUnit: "suất", isActive: true },
      ],
    } as never);
    update = vi.spyOn(locationsApi, "updateLocation").mockResolvedValue({});
  });

  const openExtras = () => fireEvent.click(screen.getByText("Ảnh và dịch vụ"));
  const images = () => document.querySelectorAll(".ant-upload-list-item");
  const save = async () => {
    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
    await waitFor(() => expect(update).toHaveBeenCalled());
    return update.mock.calls[0][1] as Record<string, unknown>;
  };

  it("sends the number of guests, and only the media and services that changed", async () => {
    renderModal();
    const guests = await screen.findByLabelText("Số khách tối đa");
    expect(guests).toHaveValue("8");
    fireEvent.change(guests, { target: { value: "6" } });
    openExtras();
    expect(await screen.findByText("Bữa sáng", { selector: "strong" })).toBeInTheDocument();

    const payload = await save();
    expect(payload).toMatchObject({ maxGuestCount: 6 });
    expect(payload).not.toHaveProperty("media");
    expect(payload).not.toHaveProperty("services");
  });

  it("uploads a new image after the ones it keeps, and saves removed services", async () => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:preview"); // jsdom has none
    const upload = vi
      .spyOn(uploads, "uploadImageWithSignature")
      .mockResolvedValue("https://img.test/new.png");
    renderModal();
    await screen.findByLabelText("Số khách tối đa");
    openExtras();
    await screen.findByText("Bữa sáng", { selector: "strong" });
    const file = new File(["x"], "new.png", { type: "image/png" });
    fireEvent.change(document.querySelector('input[type="file"]')!, {
      target: { files: [file] },
    });
    await screen.findByText("new.png");
    fireEvent.mouseDown(document.querySelector(".ant-select-clear")!);

    const payload = await save();
    expect(upload).toHaveBeenCalledWith(expect.objectContaining({ name: "new.png" }), "location");
    expect(payload.media).toEqual([
      { type: "image", url: "https://img.test/1.jpg", displayOrder: 1 },
      { type: "video", url: "https://img.test/2.mp4", displayOrder: 2 },
      { type: "image", url: "https://img.test/new.png", displayOrder: 3 },
    ]);
    expect(payload.services).toEqual([]);
  });

  it("previews saved images and stays on the step until one is left", async () => {
    vi.spyOn(locationsApi, "getLocationDetail").mockResolvedValue({
      media: media.slice(0, 1),
      services: [],
    } as never);
    renderModal();
    await screen.findByLabelText("Số khách tối đa");
    openExtras();
    await waitFor(() => expect(images()).toHaveLength(1));
    expect(images()[0].querySelector("img")).toHaveAttribute("src", media[0].url);

    fireEvent.click(images()[0].querySelector(".anticon-delete")!);
    await screen.findByText("Cần ít nhất 1 ảnh.");
    fireEvent.click(screen.getByText("Thông tin"));
    await act(async () => {}); // the check before leaving
    expect(screen.queryByLabelText("Số khách tối đa")).toBeNull();
  });

  it("edits a locked location, says why it is locked and leaves a service off", async () => {
    vi.spyOn(locationsApi, "getServices").mockResolvedValue([
      { id: 7, name: "Bữa sáng" },
      { id: 8, name: "Bữa sáng" }, // Told apart by id, not by name.
      { id: 9, name: "Wi-Fi" },
    ]);
    vi.spyOn(locationsApi, "getLocationDetail").mockResolvedValue({
      isLocked: true,
      lockReason: "Ảnh không đúng thực tế",
      media,
      services: [
        { serviceId: 8, name: "Bữa sáng", isFree: true, isActive: false },
        { serviceId: 9, name: "Wi-Fi", isFree: true, isActive: true },
      ],
    } as never);
    renderModal({ status: "locked" });
    expect(await screen.findByText(/Ảnh không đúng thực tế/)).toBeInTheDocument();
    openExtras();
    expect(await screen.findByText("Bữa sáng (đang tắt)", { selector: "strong" })).toBeInTheDocument();
    expect(screen.getByText("Wi-Fi", { selector: "strong" })).toBeInTheDocument();
    expect(images()).toHaveLength(2);
    // Remove Wi-Fi: the other one must not come back on.
    fireEvent.keyDown(screen.getByLabelText("Chọn dịch vụ"), { key: "Backspace", keyCode: 8 });

    const payload = await save();
    expect(payload.services).toEqual([
      expect.objectContaining({ serviceId: 8, isActive: false }),
    ]);
    expect(payload).not.toHaveProperty("media");
  });

  it("says so when a lock has no saved reason", async () => {
    vi.spyOn(locationsApi, "getLocationDetail").mockResolvedValue({
      isLocked: true,
      lockReason: null,
      media,
      services: [],
    } as never);
    renderModal({ status: "locked" });
    expect(await screen.findByText(/Không có lý do được lưu/)).toBeInTheDocument();
  });

  it("orders the files and picks the cover, which is never the video", async () => {
    const saved = [media[1], media[0], { ...media[0], id: 3, url: "https://img.test/3.jpg" }];
    vi.spyOn(locationsApi, "getLocationDetail").mockResolvedValue({ media: saved, services: [] } as never);
    renderModal();
    await screen.findByLabelText("Số khách tối đa");
    openExtras();
    await waitFor(() => expect(images()).toHaveLength(3));
    const names = () =>
      [...document.querySelectorAll(".create-location-modal__file")].map(
        (row) => row.querySelector(".ant-upload-list-item-name")!.textContent,
      );
    const rowOf = (name: string) =>
      within(screen.getByText(name).closest<HTMLElement>(".create-location-modal__file")!);
    expect(names()).toEqual(["Video 1", "Ảnh 2", "Ảnh 3"]);
    expect(rowOf("Ảnh 2").getByText("Ảnh bìa")).toBeInTheDocument();
    expect(rowOf("Video 1").queryByRole("button", { name: /ảnh bìa/ })).toBeNull();
    expect(rowOf("Video 1").getByRole("button", { name: "Đưa Video 1 lên" })).toBeDisabled();
    expect(rowOf("Ảnh 3").getByRole("button", { name: "Đưa Ảnh 3 xuống" })).toBeDisabled();

    fireEvent.click(rowOf("Ảnh 3").getByRole("button", { name: "Đặt Ảnh 3 làm ảnh bìa" }));
    await waitFor(() => expect(names()).toEqual(["Ảnh 3", "Video 1", "Ảnh 2"]));
    expect(rowOf("Ảnh 3").getByText("Ảnh bìa")).toBeInTheDocument();
    fireEvent.click(rowOf("Video 1").getByRole("button", { name: "Đưa Video 1 xuống" }));
    await waitFor(() => expect(names()).toEqual(["Ảnh 3", "Ảnh 2", "Video 1"]));

    expect((await save()).media).toEqual([
      { type: "image", url: "https://img.test/3.jpg", displayOrder: 1 },
      { type: "image", url: "https://img.test/1.jpg", displayOrder: 2 },
      { type: "video", url: "https://img.test/2.mp4", displayOrder: 3 },
    ]);
  });

  it("drops no other file when one of ten is removed, and says why a dropped one is refused", async () => {
    const ten = Array.from({ length: 10 }, (_, id) => ({ ...media[0], id, url: `https://img.test/${id}.jpg` }));
    vi.spyOn(locationsApi, "getLocationDetail").mockResolvedValue({ media: ten, services: [] } as never);
    renderModal();
    await screen.findByLabelText("Số khách tối đa");
    openExtras();
    await waitFor(() => expect(images()).toHaveLength(10));
    fireEvent.click(images()[0].querySelector(".anticon-delete")!);
    expect(await screen.findByText(/Đang có 9 tệp, tối đa 8 tệp/, { selector: ".ant-form-item-explain-error" })).toBeInTheDocument();
    await waitFor(() => expect(images()).toHaveLength(9)); // after its animation

    fireEvent.drop(document.querySelector(".ant-upload-drag .ant-upload-btn")!, {
      dataTransfer: { files: [new File(["x"], "bang-gia.pdf", { type: "application/pdf" })], items: [] },
    });
    expect(await screen.findByText("bang-gia.pdf")).toBeInTheDocument();
    expect(await screen.findByText(/MP4, WebM, MOV/, { selector: ".ant-form-item-explain-error" })).toBeInTheDocument();
  });

  it("stays open while saving", async () => {
    update.mockReturnValue(new Promise(() => {}));
    renderModal();
    await screen.findByLabelText("Số khách tối đa");
    await save();
    await waitFor(() => expect(screen.getByRole("button", { name: "Hủy" })).toBeDisabled());
  });

  it("does not offer images and services that could not be read", async () => {
    vi.spyOn(locationsApi, "getLocationDetail").mockRejectedValue(new Error("404"));
    renderModal({ status: "hidden" });
    await screen.findByLabelText("Số khách tối đa");
    openExtras();
    expect(await screen.findByText(/Không tải được ảnh và dịch vụ/)).toBeInTheDocument();
    expect(screen.queryByLabelText("Chọn dịch vụ")).toBeNull();

    const payload = await save();
    expect(payload).not.toHaveProperty("media");
    expect(payload).not.toHaveProperty("services");
  });

  it("limits a type with a single room to one, but keeps what was saved before", async () => {
    const first = renderModal({ locationTypeId: 2, quantity: 1 });
    await waitFor(() =>
      expect(screen.getByLabelText("Số lượng phòng")).toBeDisabled(),
    );
    first.unmount();

    renderModal({ locationTypeId: 2, quantity: 80 });
    await waitFor(() => expect(locationsApi.getLocationTypes).toHaveBeenCalledTimes(2));
    expect(await screen.findByLabelText("Số lượng phòng")).toBeEnabled();
    expect(await save()).toMatchObject({ quantity: 80 });
  });
});

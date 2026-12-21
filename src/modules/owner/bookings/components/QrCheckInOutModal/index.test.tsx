import { App as AntdApp } from "antd";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AxiosError, AxiosHeaders } from "axios";
import { QrCheckInOutModal } from "./index";

const postMock = vi.fn();
const mockModeMock = vi.fn(() => false);

vi.mock("@shared/services", () => ({
  axiosClient: {
    post: (...args: unknown[]) => postMock(...args),
  },
  cmsMockService: {
    updateBookingStatusByCode: vi.fn(),
  },
}));

vi.mock("@shared/services/mock/mockConfig", () => ({
  isMockModeEnabled: () => mockModeMock(),
}));

const renderModal = (props?: Partial<React.ComponentProps<typeof QrCheckInOutModal>>) =>
  render(
    <AntdApp>
      <QrCheckInOutModal open onClose={vi.fn()} {...props} />
    </AntdApp>,
  );

describe("QrCheckInOutModal", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockModeMock.mockReturnValue(false);
  });

  it("hides demo booking tag when mock mode is disabled", () => {
    renderModal();
    expect(screen.queryByText("SHB-20261221-01")).not.toBeInTheDocument();
  });

  it("sends only bookingCode for plain booking codes on check-in", async () => {
    postMock.mockResolvedValueOnce({ data: { bookingCode: "BK-123" } });
    const onSuccess = vi.fn();
    renderModal({ onSuccess });

    fireEvent.change(screen.getByPlaceholderText(/BK-XXXXXX/i), {
      target: { value: "BK-123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Xác nhận Check-in/i }));

    await waitFor(() => {
      expect(postMock).toHaveBeenCalledWith("/booking/check-in", {
        bookingCode: "BK-123",
      });
    });
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Đã xác nhận Check-in thành công/i)).toBeInTheDocument();
  });

  it("sends only qrToken for signed STH1 tokens on check-in", async () => {
    postMock.mockResolvedValueOnce({ data: { bookingCode: "BK-123" } });
    renderModal();

    const token = "STH1.payload.signature";
    fireEvent.change(screen.getByPlaceholderText(/BK-XXXXXX/i), {
      target: { value: token },
    });
    fireEvent.click(screen.getByRole("button", { name: /Xác nhận Check-in/i }));

    await waitFor(() => {
      expect(postMock).toHaveBeenCalledWith("/booking/check-in", {
        qrToken: token,
      });
    });
  });

  it("blocks STH1 tokens in check-out mode and sends bookingCode otherwise", async () => {
    postMock.mockResolvedValueOnce({ data: { bookingCode: "BK-999" } });
    renderModal({ initialMode: "check-out" });

    const input = screen.getByPlaceholderText(/BK-XXXXXX/i);
    fireEvent.change(input, { target: { value: "STH1.abc.def" } });
    fireEvent.click(screen.getByRole("button", { name: /Xác nhận Check-out/i }));

    expect(postMock).not.toHaveBeenCalled();
    expect(
      screen.getAllByText(/Vui lòng nhập mã đặt phòng/i).length,
    ).toBeGreaterThan(0);

    fireEvent.change(input, { target: { value: "BK-999" } });
    fireEvent.click(screen.getByRole("button", { name: /Xác nhận Check-out/i }));

    await waitFor(() => {
      expect(postMock).toHaveBeenCalledWith("/booking/complete", {
        bookingCode: "BK-999",
      });
    });
  });

  it("surfaces backend error message when check-in fails", async () => {
    const err = new AxiosError(
      "Conflict",
      "409",
      undefined,
      undefined,
      {
        status: 409,
        statusText: "Conflict",
        headers: {},
        config: { headers: new AxiosHeaders() },
        data: { message: "Booking is already checked in" },
      },
    );
    postMock.mockRejectedValueOnce(err);
    renderModal();

    fireEvent.change(screen.getByPlaceholderText(/BK-XXXXXX/i), {
      target: { value: "BK-DUP" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Xác nhận Check-in/i }));

    await waitFor(() => {
      expect(screen.getAllByText("Booking is already checked in").length).toBeGreaterThan(0);
    });
  });

  it("attaches stream srcObject to video after mount and stops tracks on unmount", async () => {
    const stopTrack = vi.fn();
    const fakeStream = { getTracks: () => [{ stop: stopTrack }] } as unknown as MediaStream;
    const origMediaDevices = navigator.mediaDevices;
    const origDetector = (window as Window & { BarcodeDetector?: unknown }).BarcodeDetector;
    const origPlay = HTMLMediaElement.prototype.play;

    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia: vi.fn().mockResolvedValue(fakeStream) },
    });
    (window as Window & { BarcodeDetector?: unknown }).BarcodeDetector = class {
      detect() {
        return Promise.resolve([]);
      }
    };
    HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined);

    try {
      const { unmount } = renderModal();
      fireEvent.click(screen.getByRole("tab", { name: /Quét Camera/i }));
      fireEvent.click(screen.getByRole("button", { name: /Kích hoạt Camera/i }));

      const video = (await screen.findByLabelText("Khung quét mã QR")) as HTMLVideoElement;
      await waitFor(() => {
        expect(video.srcObject).toBe(fakeStream);
      });

      unmount();
      expect(stopTrack).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(navigator, "mediaDevices", {
        configurable: true,
        value: origMediaDevices,
      });
      (window as Window & { BarcodeDetector?: unknown }).BarcodeDetector = origDetector;
      HTMLMediaElement.prototype.play = origPlay;
    }
  });
});

import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import {
  Alert,
  App as AntdApp,
  Button,
  Input,
  Modal,
  Segmented,
  Space,
  Tabs,
  Tag,
  Typography,
} from "antd";
import {
  CameraOutlined,
  CheckCircleOutlined,
  LoginOutlined,
  LogoutOutlined,
  QrcodeOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { axiosClient, cmsMockService } from "@shared/services";
import { isMockModeEnabled } from "@shared/services/mock/mockConfig";
import type { LocationRecord } from "@shared/types";
import { statusColor, statusLabel } from "@shared/utils";
import "./styles.scss";

const { Text } = Typography;

export type CheckInOutMode = "check-in" | "check-out";

interface BarcodeDetectorLike {
  detect(source: HTMLVideoElement): Promise<Array<{ rawValue?: string }>>;
}

type BarcodeDetectorConstructor = new (options?: {
  formats?: string[];
}) => BarcodeDetectorLike;

const buildCheckInPayload = (code: string) =>
  code.startsWith("STH1.") ? { qrToken: code } : { bookingCode: code };

const extractApiErrorMessage = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string | string[] } | undefined;
    if (Array.isArray(data?.message) && data.message.length > 0) {
      return data.message.join("; ");
    }
    if (typeof data?.message === "string" && data.message.trim()) {
      return data.message;
    }
  }
  return fallback;
};

interface QrCheckInOutModalProps {
  open: boolean;
  initialBookingCode?: string;
  initialMode?: CheckInOutMode;
  record?: LocationRecord | null;
  onClose: () => void;
  onSuccess?: () => void;
}

interface QrModalContentProps {
  initialBookingCode: string;
  initialMode: CheckInOutMode;
  record?: LocationRecord | null;
  onSuccess?: () => void;
}

function QrModalContent({
  initialBookingCode,
  initialMode,
  record,
  onSuccess,
}: QrModalContentProps) {
  const { message } = AntdApp.useApp();
  const [mode, setMode] = useState<CheckInOutMode>(initialMode);
  const [activeTab, setActiveTab] = useState("manual");
  const [bookingCode, setBookingCode] = useState(initialBookingCode);
  const [submitting, setSubmitting] = useState(false);
  const [resultMsg, setResultMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);
  const cameraGenRef = useRef(0);
  const detectedRef = useRef(false);
  const detectorRef = useRef<BarcodeDetectorLike | null>(null);
  const mockEnabled = isMockModeEnabled();

  const stopCamera = useCallback(() => {
    cameraGenRef.current += 1;
    detectedRef.current = false;
    detectorRef.current = null;
    if (scanTimerRef.current !== null) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const handleSubmit = async (overrideCode?: string) => {
    const code = (overrideCode ?? bookingCode).trim();
    if (!code) {
      message.warning(
        mode === "check-in"
          ? "Vui lòng nhập mã đặt phòng hoặc chuỗi vé QR."
          : "Vui lòng nhập mã đặt phòng để xác nhận trả phòng.",
      );
      return;
    }
    if (mode === "check-out" && code.startsWith("STH1.")) {
      const msg =
        "Vui lòng nhập mã đặt phòng (ví dụ BK-...) để xác nhận Check-out.";
      setErrorMsg(msg);
      message.warning(msg);
      return;
    }

    setSubmitting(true);
    setResultMsg(null);
    setErrorMsg(null);
    try {
      if (mode === "check-in") {
        await axiosClient.post("/booking/check-in", buildCheckInPayload(code));
        if (mockEnabled) {
          await cmsMockService.updateBookingStatusByCode(code, "checked_in");
        }
        const label = code.startsWith("STH1.") ? "vé QR đã quét" : `đơn ${code}`;
        setResultMsg(`Đã xác nhận Check-in thành công cho ${label}.`);
        message.success("Check-in thành công!");
      } else {
        await axiosClient.post("/booking/complete", { bookingCode: code });
        if (mockEnabled) {
          await cmsMockService.updateBookingStatusByCode(code, "completed");
        }
        setResultMsg(`Đã hoàn tất Check-out cho đơn ${code}.`);
        message.success("Check-out hoàn tất!");
      }
      onSuccess?.();
    } catch (error) {
      const fallback =
        mode === "check-in"
          ? "Không thể Check-in. Vui lòng kiểm tra lại mã vé."
          : "Không thể Check-out. Vui lòng kiểm tra lại mã đơn.";
      const msg = extractApiErrorMessage(error, fallback);
      setErrorMsg(msg);
      message.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestCamera = async () => {
    setCameraError(null);
    setErrorMsg(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        "Trình duyệt không hỗ trợ Camera. Vui lòng chuyển sang tab Nhập mã đơn / vé QR.",
      );
      return;
    }
    const DetectorCtor = (
      window as Window & { BarcodeDetector?: BarcodeDetectorConstructor }
    ).BarcodeDetector;
    if (!DetectorCtor) {
      setCameraError(
        "Trình duyệt không hỗ trợ giải mã QR trực tiếp. Vui lòng nhập mã đơn hoặc dán chuỗi vé QR ở tab Nhập mã đơn / vé QR.",
      );
      return;
    }
    stopCamera();
    const myGen = cameraGenRef.current;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      if (myGen !== cameraGenRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      detectorRef.current = new DetectorCtor({ formats: ["qr_code"] });
      detectedRef.current = false;
      setCameraActive(true);
    } catch {
      if (myGen === cameraGenRef.current) {
        stopCamera();
        setCameraError(
          "Không có quyền truy cập Camera hoặc không tìm thấy Webcam. Hãy nhập mã đơn thủ công.",
        );
      }
    }
  };

  useEffect(() => {
    if (!cameraActive || !streamRef.current || !videoRef.current) {
      return;
    }
    const video = videoRef.current;
    video.srcObject = streamRef.current;
    void video.play().catch(() => undefined);

    const detector = detectorRef.current;
    if (!detector) {
      return;
    }
    scanTimerRef.current = window.setInterval(() => {
      if (!videoRef.current || videoRef.current.readyState < 2 || detectedRef.current) {
        return;
      }
      void detector
        .detect(videoRef.current)
        .then((codes) => {
          if (detectedRef.current) {
            return;
          }
          const value = codes.find((item) => item.rawValue?.trim())?.rawValue?.trim();
          if (!value) {
            return;
          }
          detectedRef.current = true;
          stopCamera();
          setBookingCode(value);
          setActiveTab("manual");
          message.info("Đã quét mã QR, đang gửi xác thực...");
          void handleSubmit(value);
        })
        .catch(() => undefined);
    }, 300);

    return () => {
      if (scanTimerRef.current !== null) {
        window.clearInterval(scanTimerRef.current);
        scanTimerRef.current = null;
      }
    };
    // handleSubmit & message are stable enough per camera session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraActive, stopCamera]);

  const timeRange =
    record?.startTime && record?.endTime
      ? `${dayjs(record.startTime).format("DD/MM HH:mm")} → ${dayjs(record.endTime).format("DD/MM HH:mm")}`
      : null;

  return (
    <div className="qr-checkin-modal">
      {record ? (
        <div className="qr-checkin-modal__summary">
          <div className="qr-checkin-modal__summary-top">
            <span className="qr-checkin-modal__summary-code tabular-nums">
              {record.title}
            </span>
            <Tag color={statusColor[record.status] || "default"}>
              {statusLabel[record.status] || record.status}
            </Tag>
          </div>
          <div className="qr-checkin-modal__summary-meta">
            <span>{record.locationName || record.subtitle}</span>
            <span>Khách: {record.owner}</span>
            {timeRange ? <span className="tabular-nums">{timeRange}</span> : null}
          </div>
        </div>
      ) : null}

      <Segmented<CheckInOutMode>
        block
        className="qr-checkin-modal__mode-switch"
        value={mode}
        onChange={setMode}
        options={[
          {
            value: "check-in",
            label: (
              <Space size={6}>
                <LoginOutlined />
                <span>Nhận phòng (Check-in)</span>
              </Space>
            ),
          },
          {
            value: "check-out",
            label: (
              <Space size={6}>
                <LogoutOutlined />
                <span>Trả phòng (Check-out)</span>
              </Space>
            ),
          },
        ]}
      />

      <Tabs
        activeKey={activeTab}
        onChange={(key) => {
          setActiveTab(key);
          if (key !== "camera") {
            stopCamera();
          }
        }}
        items={[
          {
            key: "manual",
            label: "Nhập mã đơn / vé QR",
            children: (
              <Space orientation="vertical" size={14} style={{ width: "100%" }}>
                <div>
                  <Text strong style={{ display: "block", marginBottom: 6 }}>
                    Mã đặt phòng hoặc chuỗi QR ký số
                  </Text>
                  <Input
                    size="large"
                    prefix={
                      <QrcodeOutlined style={{ color: "var(--cms-text-muted)" }} />
                    }
                    placeholder="Ví dụ: BK-XXXXXX hoặc STH1...."
                    value={bookingCode}
                    onChange={(e) => setBookingCode(e.target.value)}
                    onPressEnter={() => void handleSubmit()}
                  />
                  {mockEnabled ? (
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      Mã đơn demo:
                      <Tag
                        className="qr-checkin-modal__demo-tag"
                        onClick={() => setBookingCode("SHB-20261221-01")}
                      >
                        SHB-20261221-01
                      </Tag>
                    </Text>
                  ) : null}
                </div>

                {errorMsg ? (
                  <Alert type="error" showIcon title={errorMsg} />
                ) : null}

                {resultMsg ? (
                  <Alert
                    type="success"
                    showIcon
                    icon={<CheckCircleOutlined />}
                    title={resultMsg}
                  />
                ) : null}

                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <Button
                    type="primary"
                    icon={
                      mode === "check-in" ? (
                        <LoginOutlined />
                      ) : (
                        <LogoutOutlined />
                      )
                    }
                    loading={submitting}
                    onClick={() => void handleSubmit()}
                  >
                    {mode === "check-in"
                      ? "Xác nhận Check-in"
                      : "Xác nhận Check-out"}
                  </Button>
                </div>
              </Space>
            ),
          },
          {
            key: "camera",
            label: (
              <span>
                <CameraOutlined style={{ marginRight: 6 }} />
                Quét Camera / Webcam
              </span>
            ),
            children: (
              <Space
                orientation="vertical"
                size={12}
                style={{ width: "100%", textAlign: "center", padding: "8px 0" }}
              >
                <div className="qr-checkin-modal__scanner">
                  <span className="qr-checkin-modal__scanner-corner qr-checkin-modal__scanner-corner--tl" />
                  <span className="qr-checkin-modal__scanner-corner qr-checkin-modal__scanner-corner--tr" />
                  <span className="qr-checkin-modal__scanner-corner qr-checkin-modal__scanner-corner--bl" />
                  <span className="qr-checkin-modal__scanner-corner qr-checkin-modal__scanner-corner--br" />
                  {cameraActive ? (
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      aria-label="Khung quét mã QR"
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        borderRadius: 8,
                      }}
                    />
                  ) : (
                    <>
                      <CameraOutlined
                        style={{ fontSize: 40, color: "var(--cms-accent)" }}
                      />
                      <Text type="secondary">
                        Đưa mã QR của khách hàng vào khung hình camera
                      </Text>
                    </>
                  )}
                </div>
                {cameraError ? (
                  <Alert type="warning" showIcon title={cameraError} />
                ) : null}
                {cameraActive ? (
                  <Button onClick={stopCamera}>Tắt Camera</Button>
                ) : (
                  <Button
                    type="primary"
                    icon={<CameraOutlined />}
                    onClick={() => void handleRequestCamera()}
                  >
                    Kích hoạt Camera
                  </Button>
                )}
              </Space>
            ),
          },
        ]}
      />
    </div>
  );
}

export function QrCheckInOutModal({
  open,
  initialBookingCode = "",
  initialMode = "check-in",
  record,
  onClose,
  onSuccess,
}: QrCheckInOutModalProps) {
  return (
    <Modal
      open={open}
      onCancel={onClose}
      destroyOnHidden
      footer={[
        <Button key="close" onClick={onClose}>
          Đóng
        </Button>,
      ]}
      title={
        <Space size={8}>
          <QrcodeOutlined style={{ color: "var(--cms-accent)" }} />
          <span>Xác thực nhận / trả phòng (QR Check-in / Check-out)</span>
        </Space>
      }
      width={540}
      centered
    >
      <QrModalContent
        key={`${record?.id ?? initialBookingCode}-${initialMode}-${String(open)}`}
        initialBookingCode={initialBookingCode}
        initialMode={initialMode}
        record={record}
        onSuccess={onSuccess}
      />
    </Modal>
  );
}

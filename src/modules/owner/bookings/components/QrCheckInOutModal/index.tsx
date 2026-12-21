import { useState } from "react";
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
  const [bookingCode, setBookingCode] = useState(initialBookingCode);
  const [submitting, setSubmitting] = useState(false);
  const [resultMsg, setResultMsg] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const handleSubmit = async () => {
    const code = bookingCode.trim();
    if (!code) {
      message.warning(
        mode === "check-in"
          ? "Vui lòng nhập mã đặt phòng hoặc chuỗi vé QR."
          : "Vui lòng nhập mã đặt phòng để xác nhận trả phòng.",
      );
      return;
    }

    setSubmitting(true);
    setResultMsg(null);
    try {
      if (mode === "check-in") {
        await axiosClient.post("/booking/check-in", {
          bookingCode: code,
          qrToken: code,
        });
        if (isMockModeEnabled()) {
          await cmsMockService.updateBookingStatusByCode(code, "checked_in");
        }
        setResultMsg(`Đã xác nhận Check-in thành công cho đơn ${code}.`);
        message.success("Check-in thành công!");
      } else {
        await axiosClient.post("/booking/complete", { bookingCode: code });
        if (isMockModeEnabled()) {
          await cmsMockService.updateBookingStatusByCode(code, "completed");
        }
        setResultMsg(`Đã hoàn tất Check-out cho đơn ${code}.`);
        message.success("Check-out hoàn tất!");
      }
      onSuccess?.();
    } catch {
      message.error(
        mode === "check-in"
          ? "Không thể Check-in. Vui lòng kiểm tra lại mã vé."
          : "Không thể Check-out. Vui lòng kiểm tra lại mã đơn.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        "Trình duyệt không hỗ trợ Camera. Vui lòng chuyển sang tab Nhập mã đơn / vé QR.",
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((t) => t.stop());
      setResultMsg(
        "Camera sẵn sàng. Hiện có thể bấm chọn mã mẫu SHB-20261221-01 để kiểm thử.",
      );
    } catch {
      setCameraError(
        "Không có quyền truy cập Camera hoặc không tìm thấy Webcam. Hãy nhập mã đơn thủ công.",
      );
    }
  };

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
        defaultActiveKey="manual"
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
                    placeholder="Ví dụ: SHB-20261221-01"
                    value={bookingCode}
                    onChange={(e) => setBookingCode(e.target.value)}
                    onPressEnter={() => void handleSubmit()}
                  />
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    Mã đơn demo:
                    <Tag
                      className="qr-checkin-modal__demo-tag"
                      onClick={() => setBookingCode("SHB-20261221-01")}
                    >
                      SHB-20261221-01
                    </Tag>
                  </Text>
                </div>

                {resultMsg && (
                  <Alert
                    type="success"
                    showIcon
                    icon={<CheckCircleOutlined />}
                    title={resultMsg}
                  />
                )}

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
                  <CameraOutlined
                    style={{ fontSize: 40, color: "var(--cms-accent)" }}
                  />
                  <Text type="secondary">
                    Đưa mã QR của khách hàng vào khung hình camera
                  </Text>
                </div>
                {cameraError && (
                  <Alert type="warning" showIcon title={cameraError} />
                )}
                <Button
                  type="primary"
                  icon={<CameraOutlined />}
                  onClick={() => void handleRequestCamera()}
                >
                  Kích hoạt Camera
                </Button>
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

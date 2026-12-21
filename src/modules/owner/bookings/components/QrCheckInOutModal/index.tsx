import { useState } from "react";
import {
  Alert,
  App as AntdApp,
  Button,
  Input,
  Modal,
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
import { axiosClient } from "@shared/services";

const { Text } = Typography;

interface QrCheckInOutModalProps {
  open: boolean;
  initialBookingCode?: string;
  onClose: () => void;
  onSuccess?: () => void;
}

export function QrCheckInOutModal({
  open,
  initialBookingCode = "",
  onClose,
  onSuccess,
}: QrCheckInOutModalProps) {
  const { message } = AntdApp.useApp();
  const [bookingCode, setBookingCode] = useState(initialBookingCode);
  const [submitting, setSubmitting] = useState(false);
  const [resultMsg, setResultMsg] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const handleCheckIn = async () => {
    const code = bookingCode.trim();
    if (!code) {
      message.warning("Vui lòng nhập mã đặt phòng hoặc chuỗi vé QR.");
      return;
    }
    setSubmitting(true);
    setResultMsg(null);
    try {
      await axiosClient.post("/booking/check-in", {
        bookingCode: code,
        qrToken: code,
      });
      setResultMsg(`Đã xác nhận Check-in thành công cho đơn ${code}.`);
      message.success("Check-in thành công!");
      onSuccess?.();
    } catch {
      message.error("Không thể Check-in. Vui lòng kiểm tra lại mã vé.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckOut = async () => {
    const code = bookingCode.trim();
    if (!code) {
      message.warning("Vui lòng nhập mã đặt phòng để xác nhận trả phòng.");
      return;
    }
    setSubmitting(true);
    setResultMsg(null);
    try {
      await axiosClient.post("/booking/complete", { bookingCode: code });
      setResultMsg(`Đã hoàn tất Check-out cho đơn ${code}.`);
      message.success("Check-out hoàn tất!");
      onSuccess?.();
    } catch {
      message.error("Không thể Check-out. Vui lòng kiểm tra lại mã đơn.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        "Trình duyệt không hỗ trợ Camera. Vui lòng chuyển sang tab Nhập mã thủ công.",
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((t) => t.stop());
      setResultMsg("Camera sẵn sàng. Hiện có thể dán mã QR mẫu SHB-20261221-01 để kiểm thử.");
    } catch {
      setCameraError(
        "Không có quyền truy cập Camera hoặc không tìm thấy Webcam. Hãy nhập mã đơn thủ công.",
      );
    }
  };

  return (
    <Modal
      open={open}
      onCancel={() => {
        setResultMsg(null);
        setCameraError(null);
        onClose();
      }}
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
      width={520}
      centered
    >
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
                    prefix={<QrcodeOutlined style={{ color: "var(--cms-text-muted)" }} />}
                    placeholder="Ví dụ: SHB-20261221-01"
                    value={bookingCode}
                    onChange={(e) => setBookingCode(e.target.value)}
                  />
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    Mã đơn demo sẵn sàng: <Tag>SHB-20261221-01</Tag>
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

                <Space style={{ width: "100%", justifyContent: "flex-end" }}>
                  <Button
                    icon={<LogoutOutlined />}
                    loading={submitting}
                    onClick={handleCheckOut}
                  >
                    Xác nhận Check-out
                  </Button>
                  <Button
                    type="primary"
                    icon={<LoginOutlined />}
                    loading={submitting}
                    onClick={handleCheckIn}
                  >
                    Xác nhận Check-in
                  </Button>
                </Space>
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
              <Space orientation="vertical" size={12} style={{ width: "100%", textAlign: "center", padding: "12px 0" }}>
                <div
                  style={{
                    border: "2px dashed var(--cms-border-strong)",
                    borderRadius: 12,
                    padding: "36px 20px",
                    background: "var(--cms-surface-subtle)",
                  }}
                >
                  <CameraOutlined style={{ fontSize: 40, color: "var(--cms-accent)", marginBottom: 8 }} />
                  <div>
                    <Text type="secondary">
                      Đưa mã QR của khách hàng vào khung hình camera
                    </Text>
                  </div>
                </div>
                {cameraError && <Alert type="warning" showIcon title={cameraError} />}
                <Button type="primary" icon={<CameraOutlined />} onClick={handleRequestCamera}>
                  Kích hoạt Camera
                </Button>
              </Space>
            ),
          },
        ]}
      />
    </Modal>
  );
}

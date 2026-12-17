import { Col, Form, Input, InputNumber, Modal, Row } from "antd";
import { useEffect } from "react";
import type { LocationRecord } from "@shared/types";
import { useUpdateLocation } from "../../hooks/useLocationQueries";
import type { UpdateLocationPayload } from "../../types";

interface EditLocationModalProps {
  open: boolean;
  record: LocationRecord | null;
  onClose: () => void;
}

interface EditLocationFormValues {
  name: string;
  description?: string | null;
  price: number;
  priceUnit: string;
  hourlyPrice?: number | null;
  nightlyPrice?: number | null;
  minHours?: number;
  bufferMinutes?: number;
  area?: number;
}

export function EditLocationModal({
  open,
  record,
  onClose,
}: EditLocationModalProps) {
  const [form] = Form.useForm<EditLocationFormValues>();
  const updateLocation = useUpdateLocation();

  useEffect(() => {
    if (open && record) {
      form.setFieldsValue({
        name: record.title,
        description: record.description ?? "",
        price: record.amount ?? 1,
        priceUnit: record.priceUnit ?? "VND/đêm",
        hourlyPrice: record.hourlyPrice ?? undefined,
        nightlyPrice: record.nightlyPrice ?? undefined,
        minHours: record.minHours ?? 1,
        bufferMinutes: record.bufferMinutes ?? 0,
        area: record.area ?? undefined,
      });
    }
  }, [form, open, record]);

  const handleFinish = async (values: EditLocationFormValues) => {
    if (!record) return;

    const payload: UpdateLocationPayload = {
      name: values.name.trim(),
      description: values.description?.trim() ? values.description.trim() : null,
      price: values.price,
      priceUnit: values.priceUnit.trim(),
      hourlyPrice: values.hourlyPrice ?? null,
      nightlyPrice: values.nightlyPrice ?? null,
      minHours: values.minHours ?? 1,
      bufferMinutes: values.bufferMinutes ?? 0,
      ...(values.area !== undefined && values.area !== null
        ? { area: values.area }
        : {}),
    };

    await updateLocation.mutateAsync({ id: record.id, payload });
    onClose();
  };

  return (
    <Modal
      open={open}
      title="Chỉnh sửa thông tin & cấu hình giá"
      width={680}
      onCancel={onClose}
      onOk={() => form.submit()}
      okText="Lưu thay đổi"
      cancelText="Hủy"
      confirmLoading={updateLocation.isPending}
      destroyOnHidden
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleFinish}
        disabled={updateLocation.isPending}
      >
        <Row gutter={16}>
          <Col span={16}>
            <Form.Item
              name="name"
              label="Tên địa điểm"
              rules={[{ required: true, message: "Vui lòng nhập tên địa điểm" }]}
            >
              <Input maxLength={255} placeholder="Nhập tên địa điểm" />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="area" label="Diện tích (m²)">
              <InputNumber
                min={1}
                precision={0}
                style={{ width: "100%" }}
                placeholder="Ví dụ: 45"
              />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="price"
              label="Giá mặc định"
              rules={[{ required: true, message: "Vui lòng nhập giá" }]}
            >
              <InputNumber
                min={1}
                precision={0}
                style={{ width: "100%" }}
                placeholder="Nhập giá"
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="priceUnit"
              label="Đơn vị giá"
              rules={[{ required: true, message: "Vui lòng nhập đơn vị giá" }]}
            >
              <Input maxLength={50} placeholder="Ví dụ: VND/đêm" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="hourlyPrice"
              label="Giá theo giờ (VND)"
              tooltip="Để trống nếu không hỗ trợ đặt theo giờ"
            >
              <InputNumber
                min={0}
                precision={0}
                style={{ width: "100%" }}
                placeholder="Ví dụ: 150000"
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="nightlyPrice"
              label="Giá theo đêm (VND)"
              tooltip="Để trống sẽ dùng giá mặc định"
            >
              <InputNumber
                min={0}
                precision={0}
                style={{ width: "100%" }}
                placeholder="Ví dụ: 800000"
              />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="minHours"
              label="Số giờ thuê tối thiểu"
              tooltip="Áp dụng cho đơn đặt theo giờ (mặc định 1 giờ)"
            >
              <InputNumber
                min={1}
                precision={0}
                style={{ width: "100%" }}
                placeholder="1"
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="bufferMinutes"
              label="Thời gian đệm dọn phòng (phút)"
              tooltip="Khoảng nghỉ giữa 2 lượt đặt liên tiếp (mặc định 0 phút)"
            >
              <InputNumber
                min={0}
                precision={0}
                style={{ width: "100%" }}
                placeholder="0"
              />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item name="description" label="Mô tả">
          <Input.TextArea
            rows={3}
            maxLength={2000}
            showCount
            placeholder="Nhập mô tả địa điểm"
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}

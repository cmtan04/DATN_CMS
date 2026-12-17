import { Form, Input, InputNumber, Select, Tooltip } from "antd";
import type { LocationTypeResponse } from "../../../../types";
import "./styles.scss";

interface CreateLocationBasicStepProps {
  locationTypes: LocationTypeResponse[];
  selectedLocationType?: LocationTypeResponse;
}

export function CreateLocationBasicStep({
  locationTypes,
  selectedLocationType,
}: CreateLocationBasicStepProps) {
  const isSingleLocationType = selectedLocationType?.canHaveMultiLocation == 0;
  const quantityTooltip = isSingleLocationType
    ? `${selectedLocationType.name} chỉ được có số lượng tối đa là 1.`
    : undefined;

  return (
    <div className="create-location-basic-step">
      <div className="create-location-modal__grid">
        <Form.Item
          name="name"
          label="Tên địa điểm"
          rules={[{ required: true, message: "Vui lòng nhập tên địa điểm" }]}
        >
          <Input maxLength={255} placeholder="Nhập tên địa điểm" />
        </Form.Item>
        <Form.Item
          name="locationTypeId"
          label="Loại địa điểm"
          rules={[{ required: true, message: "Vui lòng chọn loại địa điểm" }]}
        >
          <Select
            placeholder="Chọn loại địa điểm"
            options={locationTypes.map((type) => ({
              value: type.id,
              label: type.name,
            }))}
          />
        </Form.Item>
        <Form.Item
          name="price"
          label="Giá"
          rules={[{ required: true, message: "Vui lòng nhập giá" }]}
        >
          <InputNumber
            min={1}
            precision={0}
            placeholder="Nhập giá"
            className="create-location-modal__full-control"
          />
        </Form.Item>
        <Form.Item
          name="priceUnit"
          label="Đơn vị giá"
          rules={[{ required: true, message: "Vui lòng nhập đơn vị giá" }]}
        >
          <Input maxLength={50} placeholder="Ví dụ: VND/đêm" />
        </Form.Item>
        <Form.Item
          name="hourlyPrice"
          label="Giá theo giờ (VND)"
          tooltip="Để trống nếu không hỗ trợ đặt theo giờ"
        >
          <InputNumber
            min={0}
            precision={0}
            placeholder="Ví dụ: 150000"
            className="create-location-modal__full-control"
          />
        </Form.Item>
        <Form.Item
          name="nightlyPrice"
          label="Giá theo đêm (VND)"
          tooltip="Để trống sẽ dùng giá mặc định"
        >
          <InputNumber
            min={0}
            precision={0}
            placeholder="Ví dụ: 800000"
            className="create-location-modal__full-control"
          />
        </Form.Item>
        <Form.Item
          name="minHours"
          label="Số giờ thuê tối thiểu"
          tooltip="Áp dụng cho đơn đặt theo giờ (mặc định 1 giờ)"
        >
          <InputNumber
            min={1}
            precision={0}
            placeholder="1"
            className="create-location-modal__full-control"
          />
        </Form.Item>
        <Form.Item
          name="bufferMinutes"
          label="Thời gian đệm dọn phòng (phút)"
          tooltip="Khoảng nghỉ giữa 2 lượt đặt liên tiếp (mặc định 0 phút)"
        >
          <InputNumber
            min={0}
            precision={0}
            placeholder="0"
            className="create-location-modal__full-control"
          />
        </Form.Item>
        <Form.Item
          name="area"
          label="Diện tích (m²)"
          rules={[{ required: true, message: "Vui lòng nhập diện tích" }]}
        >
          <InputNumber
            min={1}
            precision={0}
            placeholder="Nhập diện tích"
            className="create-location-modal__full-control"
          />
        </Form.Item>
        <Form.Item label="Số lượng" required>
          <Tooltip title={quantityTooltip} trigger={["hover", "click"]}>
            <span className="create-location-modal__quantity-control">
              <Form.Item
                name="quantity"
                noStyle
                rules={[{ required: true, message: "Vui lòng nhập số lượng" }]}
              >
                <InputNumber
                  key={selectedLocationType?.id ?? "no-location-type"}
                  min={1}
                  precision={0}
                  disabled={isSingleLocationType}
                  className="create-location-modal__full-control"
                />
              </Form.Item>
            </span>
          </Tooltip>
        </Form.Item>
      </div>
      <Form.Item name="description" label="Mô tả">
        <Input.TextArea
          rows={4}
          maxLength={2000}
          showCount
          placeholder="Mô tả chi tiết về địa điểm..."
        />
      </Form.Item>
    </div>
  );
}

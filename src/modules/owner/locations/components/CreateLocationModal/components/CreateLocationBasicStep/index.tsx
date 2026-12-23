import { Form, Input, Select, Tooltip } from "antd";
import { FormattedNumberInput } from "@shared/components";
import type { LocationTypeResponse, RentalMode } from "../../../../types";
import "./styles.scss";

interface CreateLocationBasicStepProps {
  locationTypes: LocationTypeResponse[];
  selectedLocationType?: LocationTypeResponse;
  isSingleRoom: boolean;
}

const RENTAL_MODE_OPTIONS: { label: string; value: RentalMode }[] = [
  { label: "Theo đêm", value: "NIGHTLY" },
  { label: "Theo giờ", value: "HOURLY" },
  { label: "Cả hai (Giờ & Đêm)", value: "BOTH" },
];

export function CreateLocationBasicStep({
  locationTypes,
  selectedLocationType,
  isSingleRoom,
}: CreateLocationBasicStepProps) {
  const form = Form.useFormInstance();
  const rentalMode =
    (Form.useWatch("rentalMode", form) as RentalMode | undefined) ?? "NIGHTLY";
  const showNightly = rentalMode === "NIGHTLY" || rentalMode === "BOTH";
  const showHourly = rentalMode === "HOURLY" || rentalMode === "BOTH";

  const quantityTooltip = isSingleRoom
    ? `${selectedLocationType?.name} chỉ được có số lượng tối đa là 1.`
    : undefined;

  return (
    <div className="create-location-basic-step">
      <div className="create-location-basic-step__grid">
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
          name="rentalMode"
          label="Hình thức thuê"
          rules={[{ required: true, message: "Vui lòng chọn hình thức thuê" }]}
        >
          <Select options={RENTAL_MODE_OPTIONS} />
        </Form.Item>

        <Form.Item
          name="nightlyPrice"
          label="Đơn giá theo đêm (VND)"
          dependencies={["rentalMode"]}
          rules={
            showNightly
              ? [{ required: true, message: "Vui lòng nhập giá theo đêm" }]
              : []
          }
        >
          <FormattedNumberInput
            min={1}
            disabled={!showNightly}
            placeholder={showNightly ? "Ví dụ: 800.000" : "Không áp dụng"}
            className="create-location-modal__full-control"
          />
        </Form.Item>

        <Form.Item
          name="hourlyPrice"
          label="Đơn giá theo giờ (VND)"
          dependencies={["rentalMode"]}
          rules={
            showHourly
              ? [{ required: true, message: "Vui lòng nhập đơn giá theo giờ" }]
              : []
          }
        >
          <FormattedNumberInput
            min={1}
            disabled={!showHourly}
            placeholder={showHourly ? "Ví dụ: 150.000" : "Không áp dụng"}
            className="create-location-modal__full-control"
          />
        </Form.Item>

        <Form.Item
          name="minHours"
          label="Số giờ thuê tối thiểu"
          tooltip="Áp dụng cho đơn đặt theo giờ (mặc định 1 giờ)"
        >
          <FormattedNumberInput
            min={1}
            disabled={!showHourly}
            placeholder={showHourly ? "1" : "Không áp dụng"}
            className="create-location-modal__full-control"
          />
        </Form.Item>

        <Form.Item
          name="bufferMinutes"
          label="Thời gian đệm dọn phòng (phút)"
          tooltip="Khoảng nghỉ giữa 2 lượt đặt liên tiếp (mặc định 0 phút)"
        >
          <FormattedNumberInput
            min={0}
            placeholder="0"
            className="create-location-modal__full-control"
          />
        </Form.Item>

        <Form.Item
          name="area"
          label="Diện tích (m²)"
          rules={[{ required: true, message: "Vui lòng nhập diện tích" }]}
        >
          <FormattedNumberInput
            min={1}
            placeholder="Nhập diện tích"
            className="create-location-modal__full-control"
          />
        </Form.Item>

        <Form.Item
          name="maxGuestCount"
          label="Số khách tối đa"
          rules={[{ required: true, message: "Vui lòng nhập số khách tối đa" }]}
        >
          <FormattedNumberInput
            min={1}
            placeholder="Ví dụ: 4"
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
                <FormattedNumberInput
                  key={selectedLocationType?.id ?? "no-location-type"}
                  min={1}
                  disabled={isSingleRoom}
                  aria-label="Số lượng phòng"
                  className="create-location-modal__full-control"
                />
              </Form.Item>
            </span>
          </Tooltip>
        </Form.Item>
      </div>

      <Form.Item name="description" label="Mô tả">
        <Input.TextArea
          rows={3}
          maxLength={2000}
          showCount
          placeholder="Mô tả chi tiết về địa điểm..."
        />
      </Form.Item>
    </div>
  );
}

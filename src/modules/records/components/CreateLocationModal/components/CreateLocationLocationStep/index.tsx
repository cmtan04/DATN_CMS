import { Alert, AutoComplete, Form, Input, InputNumber, Spin } from "antd";
import type { useLocationPicker } from "@modules/records/hooks";
import type { LocationSearchResult } from "@modules/records/types";
import { LocationMap } from "../LocationMap";
import "./styles.scss";

interface CreateLocationLocationStepProps {
  open: boolean;
  disabled: boolean;
  locationPicker: ReturnType<typeof useLocationPicker>;
}

export function CreateLocationLocationStep({
  open,
  disabled,
  locationPicker,
}: CreateLocationLocationStepProps) {
  const locationSearchOptions = locationPicker.locationSearchResults.map(
    (result: LocationSearchResult) => ({
      value: result.id,
      label: (
        <span
          className="create-location-modal__location-option"
          title={result.displayName}
        >
          {result.displayName}
        </span>
      ),
    }),
  );

  return (
    <div className="create-location-location-step">
      <div className="create-location-modal__location">
        <div className="create-location-modal__map-panel">
          <Alert
            type="info"
            message="Chọn vị trí trên bản đồ, hệ thống sẽ tự động tính toán địa chỉ."
            showIcon
          />
          <div className="create-location-modal__map-stage">
            <AutoComplete
              allowClear
              className="create-location-modal__location-search"
              disabled={disabled}
              filterOption={false}
              notFoundContent={
                locationPicker.isSearchingLocation ? "Đang tìm..." : null
              }
              options={locationSearchOptions}
              placeholder="Tìm địa chỉ trên bản đồ"
              popupMatchSelectWidth
              value={locationPicker.locationSearchKeyword}
              onChange={locationPicker.setLocationSearchKeyword}
              onSelect={locationPicker.handleLocationSearchSelect}
            />
            <LocationMap
              open={open}
              disabled={disabled}
              position={locationPicker.selectedPosition}
              onSelect={locationPicker.handleLocationSelect}
            />
          </div>
        </div>
        <Spin spinning={locationPicker.isResolvingAddress}>
          <Form.Item
            name="fullAddress"
            label="Địa chỉ đầy đủ"
            rules={[{ required: true, message: "Vui lòng chọn địa chỉ" }]}
          >
            <Input.TextArea
              readOnly
              autoSize={{ minRows: 2, maxRows: 4 }}
              maxLength={255}
            />
          </Form.Item>
          <div className="create-location-modal__grid">
            <Form.Item
              name="province"
              label="Tỉnh/Thành"
              rules={[{ required: true, message: "Thiếu tỉnh/thành" }]}
            >
              <Input readOnly maxLength={255} />
            </Form.Item>
            <Form.Item
              name="district"
              label="Phường/Xã"
              rules={[{ required: true, message: "Thiếu phường/xã" }]}
            >
              <Input readOnly maxLength={255} />
            </Form.Item>
            <Form.Item
              name="country"
              label="Quốc gia"
              rules={[{ required: true, message: "Thiếu quốc gia" }]}
            >
              <Input readOnly maxLength={255} />
            </Form.Item>
            <Form.Item
              name="region"
              label="Khu vực"
              rules={[{ required: true, message: "Thiếu khu vực" }]}
            >
              <Input readOnly maxLength={255} />
            </Form.Item>
          </div>
          <Form.Item
            name="lat"
            hidden
            rules={[
              { required: true, message: "Vui lòng chọn vị trí trên bản đồ." },
            ]}
          >
            <InputNumber />
          </Form.Item>
          <Form.Item
            name="lng"
            hidden
            rules={[
              { required: true, message: "Vui lòng chọn vị trí trên bản đồ." },
            ]}
          >
            <InputNumber />
          </Form.Item>
          {locationPicker.locationError ? (
            <Alert
              type="warning"
              message={locationPicker.locationError}
              showIcon
            />
          ) : null}
        </Spin>
      </div>
    </div>
  );
}

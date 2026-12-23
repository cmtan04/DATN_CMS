import { InboxOutlined } from "@ant-design/icons";
import {
  Card,
  Checkbox,
  Empty,
  Form,
  Input,
  Select,
  Typography,
  Upload,
} from "antd";
import { FormattedNumberInput } from "@shared/components";
import type { FormInstance } from "antd";
import type {
  CreateLocationFormValues,
  ServiceCatalogItem,
} from "../../../../types";
import {
  getUploadFileList,
  validateLocationImages,
} from "../../../../utils/createLocationRequest";
import "./styles.scss";

const { Dragger } = Upload;

interface CreateLocationMediaServicesStepProps {
  form: FormInstance<CreateLocationFormValues>;
  services: ServiceCatalogItem[];
}

export function CreateLocationMediaServicesStep({
  form,
  services,
}: CreateLocationMediaServicesStepProps) {
  const selectedServiceIds = Form.useWatch("serviceIds", form) ?? [];
  // Preserved values too: isActive has no field of its own.
  const serviceConfig =
    Form.useWatch("serviceConfig", { form, preserve: true }) ?? {};

  return (
    <div className="create-location-media-services-step">
      <div className="create-location-modal__media-services">
        <Card title="Ảnh địa điểm" className="create-location-modal__step-card">
          <Form.Item
            name="images"
            valuePropName="fileList"
            getValueFromEvent={getUploadFileList}
            rules={[{ validator: validateLocationImages }]}
            className="create-location-modal__upload-item"
          >
            <Dragger
              listType="picture"
              beforeUpload={() => false}
              accept="image/jpeg,image/png,image/webp"
              maxCount={8}
              multiple
            >
              <p className="ant-upload-drag-icon">
                <InboxOutlined />
              </p>
              <p className="ant-upload-text">Kéo thả hoặc bấm để tải ảnh</p>
              <p className="ant-upload-hint">
                Tối đa 8 ảnh JPEG, PNG hoặc WebP
              </p>
            </Dragger>
          </Form.Item>
        </Card>

        <Card title="Dịch vụ" className="create-location-modal__step-card">
          <Form.Item name="serviceIds" label="Chọn dịch vụ">
            <Select
              mode="multiple"
              allowClear
              showSearch
              filterOption={(input, option) =>
                String(option?.label ?? "")
                  .toLocaleLowerCase()
                  .includes(input.trim().toLocaleLowerCase())
              }
              maxTagCount="responsive"
              notFoundContent="Không có dịch vụ phù hợp"
              options={services.map((service) => ({
                label: service.name,
                value: service.id,
              }))}
              placeholder="Chọn dịch vụ"
            />
          </Form.Item>

          {selectedServiceIds.length === 0 ? (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="Chưa chọn dịch vụ"
              className="create-location-modal__service-empty"
            />
          ) : (
            <div className="create-location-modal__service-list">
              {selectedServiceIds.map((serviceId: number) => {
                const service = services.find((item) => item.id === serviceId);
                const config = serviceConfig[String(serviceId)];
                const isFree = config?.isFree ?? true;

                return (
                  <div
                    key={serviceId}
                    className="create-location-modal__service-row"
                  >
                    <Typography.Text
                      strong
                      className="create-location-modal__service-name"
                    >
                      {service?.name ?? `#${serviceId}`}
                      {config?.isActive === false && " (đang tắt)"}
                    </Typography.Text>
                    <Form.Item
                      name={["serviceConfig", String(serviceId), "isFree"]}
                      valuePropName="checked"
                      initialValue
                    >
                      <Checkbox>Miễn phí</Checkbox>
                    </Form.Item>
                    <Form.Item
                      name={["serviceConfig", String(serviceId), "price"]}
                      rules={
                        isFree
                          ? undefined
                          : [
                              {
                                required: true,
                                message: "Nhập giá dịch vụ.",
                              },
                            ]
                      }
                    >
                      <FormattedNumberInput
                        min={1}
                        disabled={isFree}
                        placeholder="Giá"
                        className="create-location-modal__full-control"
                      />
                    </Form.Item>
                    <Form.Item
                      name={["serviceConfig", String(serviceId), "priceUnit"]}
                    >
                      <Input
                        maxLength={50}
                        placeholder="Đơn vị"
                        disabled={isFree}
                      />
                    </Form.Item>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

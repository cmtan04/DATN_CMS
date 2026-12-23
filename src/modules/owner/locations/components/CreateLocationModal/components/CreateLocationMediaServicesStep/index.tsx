import type { ReactNode } from "react";
import { ArrowDownOutlined, ArrowUpOutlined, InboxOutlined } from "@ant-design/icons";
import {
  Button,
  Card,
  Checkbox,
  Empty,
  Form,
  Input,
  Select,
  Tag,
  Typography,
  Upload,
} from "antd";
import { FormattedNumberInput } from "@shared/components";
import type { FormInstance, UploadFile } from "antd";
import { UPLOAD_LIMITS } from "@shared/services/upload.service";
import type {
  CreateLocationFormValues,
  ServiceCatalogItem,
} from "../../../../types";
import {
  getUploadFileList,
  isVideoFile,
  validateLocationMedia,
} from "../../../../utils/createLocationRequest";
import "./styles.scss";

const { Dragger } = Upload;

interface CreateLocationMediaServicesStepProps {
  form: FormInstance<CreateLocationFormValues>;
  services: ServiceCatalogItem[];
  /** Undefined for a new location. */
  savedImages?: UploadFile[];
}

const ACCEPT = [...UPLOAD_LIMITS.image.types, ...UPLOAD_LIMITS.video.types].join();

export function CreateLocationMediaServicesStep({
  form,
  services,
  savedImages,
}: CreateLocationMediaServicesStepProps) {
  const selectedServiceIds = Form.useWatch("serviceIds", form) ?? [];
  // Preserved values too: isActive has no field of its own.
  const serviceConfig =
    Form.useWatch("serviceConfig", { form, preserve: true }) ?? {};

  const moveFile = (files: UploadFile[], from: number, to: number) => {
    const next = [...files];
    next.splice(to, 0, ...next.splice(from, 1));
    form.setFieldValue("images", next);
    void form.validateFields(["images"]).catch(() => undefined);
  };

  const renderFile = (row: ReactNode, file: UploadFile, files: UploadFile[]) => {
    const index = files.findIndex(({ uid }) => uid === file.uid);
    // The API skips videos when it picks the cover.
    const isCover = files.find((item) => !isVideoFile(item))?.uid === file.uid;
    return (
      <div className="create-location-modal__file">
        <div className="create-location-modal__file-row">{row}</div>
        <div className="create-location-modal__file-actions">
          {isCover ? (
            <Tag color="green">Ảnh bìa</Tag>
          ) : (
            !isVideoFile(file) && (
              <Button
                size="small"
                aria-label={`Đặt ${file.name} làm ảnh bìa`}
                onClick={() => moveFile(files, index, 0)}
              >
                Đặt làm ảnh bìa
              </Button>
            )
          )}
          <Button
            type="text"
            size="small"
            icon={<ArrowUpOutlined />}
            aria-label={`Đưa ${file.name} lên`}
            disabled={index === 0}
            onClick={() => moveFile(files, index, index - 1)}
          />
          <Button
            type="text"
            size="small"
            icon={<ArrowDownOutlined />}
            aria-label={`Đưa ${file.name} xuống`}
            disabled={index === files.length - 1}
            onClick={() => moveFile(files, index, index + 1)}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="create-location-media-services-step">
      <div className="create-location-modal__media-services">
        <Card title="Ảnh và video" className="create-location-modal__step-card">
          <Form.Item
            name="images"
            valuePropName="fileList"
            getValueFromEvent={getUploadFileList}
            rules={[
              {
                validator: (_, files?: UploadFile[]) =>
                  validateLocationMedia(files, savedImages),
              },
            ]}
            className="create-location-modal__upload-item"
          >
            <Dragger
              listType="picture"
              beforeUpload={() => false}
              // Native: a dropped file of another type is listed and refused
              // by the rule, instead of vanishing without a word.
              accept={{ format: ACCEPT, filter: "native" }}
              itemRender={renderFile}
              multiple
            >
              <p className="ant-upload-drag-icon">
                <InboxOutlined />
              </p>
              <p className="ant-upload-text">Kéo thả hoặc bấm để chọn ảnh, video</p>
              <p className="ant-upload-hint">
                Tối đa 8 tệp, ít nhất 1 ảnh và tối đa 1 video. Ảnh JPEG, PNG,
                WebP đến 10 MB; video MP4, WebM, MOV đến 50 MB.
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

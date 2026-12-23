import { Alert, Button, Form, Modal, Spin, Steps } from "antd";
import type { LocationRecord } from "@shared/types";
import {
  CREATE_LOCATION_INITIAL_VALUES,
  useCreateLocationWorkflow,
} from "../../hooks/useCreateLocationWorkflow";
import { CreateLocationBasicStep } from "./components/CreateLocationBasicStep";
import { CreateLocationLocationStep } from "./components/CreateLocationLocationStep";
import { CreateLocationMediaServicesStep } from "./components/CreateLocationMediaServicesStep";
import "./styles.scss";

interface CreateLocationModalProps {
  open: boolean;
  record?: LocationRecord | null;
  onClose: () => void;
}

const STEP_ITEMS = [
  { title: "Thông tin" },
  { title: "Vị trí" },
  { title: "Ảnh và dịch vụ" },
];

export function CreateLocationModal({
  open,
  record,
  onClose,
}: CreateLocationModalProps) {
  const workflow = useCreateLocationWorkflow({ open, record, onClose });

  const content = [
    <CreateLocationBasicStep
      key="basic"
      locationTypes={workflow.locationTypes}
      selectedLocationType={workflow.selectedLocationType}
      isSingleRoom={workflow.isSingleRoom}
    />,
    <CreateLocationLocationStep
      key="location"
      open={open}
      disabled={workflow.isSubmitting}
      locationPicker={workflow.locationPicker}
    />,
    workflow.extrasProblem ? (
      <Alert key="extras" type="info" showIcon title={workflow.extrasProblem} />
    ) : (
      <CreateLocationMediaServicesStep
        key="media-services"
        form={workflow.form}
        services={workflow.services}
        savedImages={workflow.savedImages}
      />
    ),
  ];

  return (
    <Modal
      title={workflow.isEditMode ? "Chỉnh sửa địa điểm" : "Thêm địa điểm"}
      width="80vw"
      open={open}
      rootClassName="create-location-modal"
      onCancel={workflow.close}
      destroyOnHidden
      footer={[
        <Button
          key="cancel"
          disabled={workflow.isSubmitting}
          onClick={workflow.close}
        >
          Hủy
        </Button>,
        workflow.currentStep > 0 ? (
          <Button
            key="back"
            disabled={workflow.isSubmitting}
            onClick={workflow.back}
          >
            Quay lại
          </Button>
        ) : null,
        workflow.currentStep < STEP_ITEMS.length - 1 ? (
          <Button
            key="next"
            type={workflow.isEditMode ? "default" : "primary"}
            onClick={workflow.next}
          >
            Tiếp tục
          </Button>
        ) : null,
        workflow.isEditMode && workflow.currentStep < STEP_ITEMS.length - 1 ? (
          <Button
            key="save-inline"
            type="primary"
            loading={workflow.isSubmitting}
            onClick={() => void workflow.saveEdit()}
          >
            Lưu thay đổi
          </Button>
        ) : null,
        workflow.currentStep === STEP_ITEMS.length - 1 ? (
          <Button
            key="submit"
            type="primary"
            loading={workflow.isSubmitting}
            onClick={() => workflow.form.submit()}
          >
            {workflow.isEditMode ? "Lưu thay đổi" : "Tạo địa điểm"}
          </Button>
        ) : null,
      ]}
    >
      <Steps
        current={workflow.currentStep}
        items={STEP_ITEMS}
        onChange={workflow.isEditMode ? workflow.goToStep : undefined}
        className="create-location-modal__steps"
      />
      {workflow.lockReason && (
        <Alert
          type="warning"
          showIcon
          className="create-location-modal__lock"
          title="Địa điểm đang bị khóa"
          description={
            <>
              <div className="create-location-modal__lock-reason">
                Lý do: {workflow.lockReason}
              </div>
              Sửa xong, bấm Yêu cầu mở khóa trong danh sách địa điểm.
            </>
          }
        />
      )}
      <Spin spinning={workflow.isLoadingOptions}>
        <Form
          form={workflow.form}
          layout="vertical"
          preserve
          initialValues={CREATE_LOCATION_INITIAL_VALUES}
          onFinish={workflow.submit}
          disabled={workflow.isSubmitting}
        >
          <div
            className={`create-location-modal__step-content ${
              workflow.currentStep === 2
                ? "create-location-modal__step-content--media-services"
                : ""
            }`}
          >
            {content[workflow.currentStep]}
          </div>
        </Form>
      </Spin>
    </Modal>
  );
}

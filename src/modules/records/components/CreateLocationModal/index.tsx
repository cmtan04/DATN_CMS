import { Button, Form, Modal, Spin, Steps } from "antd";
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
  onClose: () => void;
}

const STEP_ITEMS = [
  { title: "Thông tin" },
  { title: "Vị trí" },
  { title: "Ảnh và dịch vụ" },
];

export function CreateLocationModal({
  open,
  onClose,
}: CreateLocationModalProps) {
  const workflow = useCreateLocationWorkflow({ open, onClose });

  const content = [
    <CreateLocationBasicStep
      key="basic"
      locationTypes={workflow.locationTypes}
      selectedLocationType={workflow.selectedLocationType}
    />,
    <CreateLocationLocationStep
      key="location"
      open={open}
      disabled={workflow.isSubmitting}
      locationPicker={workflow.locationPicker}
    />,
    <CreateLocationMediaServicesStep
      key="media-services"
      form={workflow.form}
      services={workflow.services}
      isCreatingService={workflow.isCreatingService}
      servicePicker={workflow.servicePicker}
    />,
  ];

  return (
    <Modal
      title="Thêm địa điểm"
      width="80vw"
      open={open}
      rootClassName="create-location-modal"
      onCancel={workflow.close}
      destroyOnHidden
      footer={[
        <Button key="cancel" onClick={workflow.close}>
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
          <Button key="next" type="primary" onClick={workflow.next}>
            Tiếp tục
          </Button>
        ) : (
          <Button
            key="submit"
            type="primary"
            loading={workflow.isSubmitting}
            onClick={() => workflow.form.submit()}
          >
            Tạo địa điểm
          </Button>
        ),
      ]}
    >
      <Steps
        current={workflow.currentStep}
        items={STEP_ITEMS}
        className="create-location-modal__steps"
      />
      <Spin spinning={workflow.isLoadingOptions}>
        <Form
          form={workflow.form}
          layout="vertical"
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

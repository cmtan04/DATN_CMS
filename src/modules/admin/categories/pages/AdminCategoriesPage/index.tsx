import { useState } from "react";
import {
  App as AntdApp,
  Button,
  Card,
  Form,
  Input,
  Modal,
  Space,
  Switch,
  Table,
  Tabs,
  Tag,
  Tooltip,
} from "antd";
import {
  CarOutlined,
  CloudOutlined,
  CoffeeOutlined,
  CustomerServiceOutlined,
  DeleteOutlined,
  DesktopOutlined,
  EditOutlined,
  FireOutlined,
  KeyOutlined,
  PlusOutlined,
  SafetyCertificateOutlined,
  ShopOutlined,
  StarOutlined,
  SunOutlined,
  TagsOutlined,
  WifiOutlined,
} from "@ant-design/icons";
import type { ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@shared/components";
import { axiosClient } from "@shared/services";

interface CategoryItem {
  id: number;
  name: string;
  code: string;
  typeUnit: string;
  canHaveMultiRoom?: boolean;
  isActive?: boolean;
}

interface ServiceItem {
  id: number;
  name: string;
  icon?: string;
  isActive?: boolean;
}

interface ServiceIconOption {
  value: string;
  label: string;
  icon: ReactNode;
}

const SERVICE_ICON_OPTIONS: ServiceIconOption[] = [
  { value: "wifi", label: "Wi-Fi", icon: <WifiOutlined /> },
  { value: "snow", label: "Điều hòa", icon: <CloudOutlined /> },
  { value: "car", label: "Đỗ xe", icon: <CarOutlined /> },
  { value: "pool", label: "Hồ bơi", icon: <SunOutlined /> },
  { value: "key", label: "Tự nhận phòng", icon: <KeyOutlined /> },
  { value: "coffee", label: "Ăn sáng", icon: <CoffeeOutlined /> },
  { value: "tv", label: "TV / Làm việc", icon: <DesktopOutlined /> },
  { value: "kitchen", label: "Bếp / BBQ", icon: <FireOutlined /> },
  { value: "security", label: "An ninh", icon: <SafetyCertificateOutlined /> },
  { value: "support", label: "Hỗ trợ 24/7", icon: <CustomerServiceOutlined /> },
  { value: "shop", label: "Tiện lợi", icon: <ShopOutlined /> },
  { value: "star", label: "Khác", icon: <StarOutlined /> },
];

const getServiceIconOption = (code?: string): ServiceIconOption =>
  SERVICE_ICON_OPTIONS.find((item) => item.value === code) ??
  SERVICE_ICON_OPTIONS[SERVICE_ICON_OPTIONS.length - 1];

function ServiceIconPicker({
  value = "star",
  onChange,
}: {
  value?: string;
  onChange?: (val: string) => void;
}) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(3, 1fr)",
        gap: 8,
      }}
    >
      {SERVICE_ICON_OPTIONS.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange?.(opt.value)}
            style={{
              alignItems: "center",
              background: active
                ? "var(--cms-accent-soft)"
                : "var(--cms-surface-subtle)",
              border: `1px solid ${
                active ? "var(--cms-accent-border)" : "var(--cms-border)"
              }`,
              borderRadius: 8,
              color: active ? "var(--cms-accent)" : "var(--cms-text)",
              cursor: "pointer",
              display: "flex",
              fontSize: 13,
              fontWeight: active ? 600 : 500,
              gap: 6,
              padding: "8px 10px",
              transition: "all 0.15s ease",
            }}
          >
            <span style={{ fontSize: 15, display: "inline-flex" }}>
              {opt.icon}
            </span>
            <span
              style={{
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {opt.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

type ModalState =
  | { kind: "category"; record?: CategoryItem }
  | { kind: "service"; record?: ServiceItem }
  | null;

export function AdminCategoriesPage() {
  const { message, modal } = AntdApp.useApp();
  const queryClient = useQueryClient();
  const [modalState, setModalState] = useState<ModalState>(null);
  const [form] = Form.useForm();

  const categoriesQuery = useQuery({
    queryKey: ["admin", "location-types"],
    queryFn: async () => {
      const { data } = await axiosClient.get<CategoryItem[]>("/locations/location-types");
      return Array.isArray(data) ? data : [];
    },
  });

  const servicesQuery = useQuery({
    queryKey: ["admin", "services"],
    queryFn: async () => {
      const { data } = await axiosClient.get<ServiceItem[]>("/services");
      return Array.isArray(data) ? data : [];
    },
  });

  const closeModal = () => {
    setModalState(null);
    form.resetFields();
  };

  const openCreateModal = (kind: "category" | "service") => {
    form.resetFields();
    if (kind === "category") {
      form.setFieldsValue({ typeUnit: "phòng", canHaveMultiRoom: true });
    } else {
      form.setFieldsValue({ icon: "star" });
    }
    setModalState({ kind });
  };

  const openEditCategory = (record: CategoryItem) => {
    form.setFieldsValue({
      name: record.name,
      code: record.code,
      typeUnit: record.typeUnit,
      canHaveMultiRoom: Boolean(record.canHaveMultiRoom),
    });
    setModalState({ kind: "category", record });
  };

  const openEditService = (record: ServiceItem) => {
    form.setFieldsValue({
      name: record.name,
      icon: record.icon || "star",
    });
    setModalState({ kind: "service", record });
  };

const extractApiError = (error: unknown, fallback: string): string => {
  const msg = (
    error as { response?: { data?: { message?: string | string[] } } }
  )?.response?.data?.message;
  if (Array.isArray(msg) && msg.length > 0) return msg.join(", ");
  if (typeof msg === "string" && msg.trim()) return msg;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
};

  const createCategory = useMutation({
    mutationFn: async (values: Partial<CategoryItem>) =>
      axiosClient.post("/admin/location-types", values),
    onSuccess: () => {
      message.success("Đã thêm loại hình không gian mới.");
      void queryClient.invalidateQueries({ queryKey: ["admin", "location-types"] });
      closeModal();
    },
    onError: (error: unknown) => {
      message.error(extractApiError(error, "Không thể thêm loại hình không gian."));
    },
  });

  const updateCategory = useMutation({
    mutationFn: async ({
      id,
      values,
    }: {
      id: number;
      values: Partial<CategoryItem>;
    }) => axiosClient.patch(`/admin/location-types/${id}`, values),
    onSuccess: () => {
      message.success("Đã cập nhật loại hình không gian.");
      void queryClient.invalidateQueries({ queryKey: ["admin", "location-types"] });
      closeModal();
    },
    onError: (error: unknown) => {
      message.error(extractApiError(error, "Không thể cập nhật loại hình không gian."));
    },
  });

  const deleteCategory = useMutation({
    mutationFn: async (id: number) =>
      axiosClient.delete(`/admin/location-types/${id}`),
    onSuccess: () => {
      message.success("Đã xóa loại hình không gian.");
      void queryClient.invalidateQueries({ queryKey: ["admin", "location-types"] });
    },
    onError: (error: unknown) => {
      message.error(extractApiError(error, "Không thể xóa loại hình không gian."));
    },
  });

  const createService = useMutation({
    mutationFn: async (values: Partial<ServiceItem>) =>
      axiosClient.post("/services", values),
    onSuccess: () => {
      message.success("Đã thêm tiện ích dịch vụ mới.");
      void queryClient.invalidateQueries({ queryKey: ["admin", "services"] });
      closeModal();
    },
    onError: (error: unknown) => {
      message.error(extractApiError(error, "Không thể thêm tiện ích dịch vụ."));
    },
  });

  const updateService = useMutation({
    mutationFn: async ({
      id,
      values,
    }: {
      id: number;
      values: Partial<ServiceItem>;
    }) => axiosClient.patch(`/services/${id}`, values),
    onSuccess: () => {
      message.success("Đã cập nhật tiện ích dịch vụ.");
      void queryClient.invalidateQueries({ queryKey: ["admin", "services"] });
      closeModal();
    },
    onError: (error: unknown) => {
      message.error(extractApiError(error, "Không thể cập nhật tiện ích dịch vụ."));
    },
  });

  const deleteService = useMutation({
    mutationFn: async (id: number) => axiosClient.delete(`/services/${id}`),
    onSuccess: () => {
      message.success("Đã xóa tiện ích dịch vụ.");
      void queryClient.invalidateQueries({ queryKey: ["admin", "services"] });
    },
    onError: (error: unknown) => {
      message.error(extractApiError(error, "Không thể xóa tiện ích dịch vụ."));
    },
  });

  const toggleCategory = useMutation({
    mutationFn: async ({ id, isActive }: { id: number; isActive: boolean }) =>
      axiosClient.patch(`/admin/location-types/${id}`, { isActive }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "location-types"] });
    },
    onError: (error: unknown) => {
      message.error(extractApiError(error, "Không thể cập nhật trạng thái loại hình."));
    },
  });

  const toggleService = useMutation({
    mutationFn: async ({ id, isActive }: { id: number; isActive: boolean }) =>
      axiosClient.patch(`/services/${id}`, { isActive }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "services"] });
    },
    onError: (error: unknown) => {
      message.error(extractApiError(error, "Không thể cập nhật trạng thái tiện ích."));
    },
  });

  const confirmDeleteCategory = (record: CategoryItem) => {
    modal.confirm({
      centered: true,
      title: "Xóa loại hình không gian?",
      content: `Bạn có chắc muốn xóa loại hình "${record.name}" khỏi hệ thống?`,
      okText: "Xóa",
      cancelText: "Hủy",
      okButtonProps: { danger: true },
      onOk: () => deleteCategory.mutateAsync(record.id),
    });
  };

  const confirmDeleteService = (record: ServiceItem) => {
    modal.confirm({
      centered: true,
      title: "Xóa tiện ích dịch vụ?",
      content: `Bạn có chắc muốn xóa tiện ích "${record.name}" khỏi hệ thống?`,
      okText: "Xóa",
      cancelText: "Hủy",
      okButtonProps: { danger: true },
      onOk: () => deleteService.mutateAsync(record.id),
    });
  };

  const isEditing = Boolean(modalState?.record);
  const isSubmitting =
    createCategory.isPending ||
    updateCategory.isPending ||
    createService.isPending ||
    updateService.isPending;

  return (
    <Space orientation="vertical" size={16} style={{ width: "100%" }}>
      <PageHeader
        title="Danh mục loại hình & tiện ích"
        description="Quản lý loại hình không gian và danh mục tiện ích dịch vụ toàn hệ thống (UC-10.2)."
      />
      <Card>
        <Tabs
          items={[
            {
              key: "types",
              label: (
                <span>
                  <TagsOutlined style={{ marginRight: 6 }} />
                  Loại hình không gian
                </span>
              ),
              children: (
                <>
                  <div style={{ marginBottom: 16, display: "flex", justifyContent: "flex-end" }}>
                    <Button
                      type="primary"
                      icon={<PlusOutlined />}
                      onClick={() => openCreateModal("category")}
                    >
                      Thêm loại hình
                    </Button>
                  </div>
                  <Table
                    rowKey="id"
                    className="app-data-table"
                    scroll={{ x: "max-content" }}
                    loading={categoriesQuery.isLoading}
                    dataSource={categoriesQuery.data ?? []}
                    pagination={false}
                    columns={[
                      {
                        title: "Tên loại hình",
                        dataIndex: "name",
                        key: "name",
                      },
                      {
                        title: "Mã",
                        dataIndex: "code",
                        key: "code",
                        width: 140,
                        align: "center",
                        render: (code: string) => <Tag color="blue">{code}</Tag>,
                      },
                      {
                        title: "Đơn vị",
                        dataIndex: "typeUnit",
                        key: "typeUnit",
                        width: 130,
                        align: "left",
                      },
                      {
                        title: "Nhiều phòng",
                        dataIndex: "canHaveMultiRoom",
                        key: "canHaveMultiRoom",
                        width: 130,
                        align: "center",
                        render: (val: boolean) =>
                          val ? <Tag color="green">Có</Tag> : <Tag>Không</Tag>,
                      },
                      {
                        title: "Trạng thái",
                        dataIndex: "isActive",
                        key: "isActive",
                        width: 120,
                        align: "center",
                        render: (val: boolean | undefined, record: CategoryItem) => (
                          <Switch
                            checked={val !== false}
                            onChange={(checked) =>
                              toggleCategory.mutate({ id: record.id, isActive: checked })
                            }
                          />
                        ),
                      },
                      {
                        title: "Thao tác",
                        key: "actions",
                        width: 110,
                        align: "left",
                        render: (_: unknown, record: CategoryItem) => (
                          <Space size={4}>
                            <Tooltip title="Chỉnh sửa">
                              <Button
                                type="text"
                                size="small"
                                icon={<EditOutlined />}
                                onClick={() => openEditCategory(record)}
                                aria-label="Chỉnh sửa"
                              />
                            </Tooltip>
                            <Tooltip title="Xóa">
                              <Button
                                type="text"
                                size="small"
                                danger
                                icon={<DeleteOutlined />}
                                onClick={() => confirmDeleteCategory(record)}
                                aria-label="Xóa"
                              />
                            </Tooltip>
                          </Space>
                        ),
                      },
                    ]}
                  />
                </>
              ),
            },
            {
              key: "services",
              label: "Tiện ích dịch vụ",
              children: (
                <>
                  <div style={{ marginBottom: 16, display: "flex", justifyContent: "flex-end" }}>
                    <Button
                      type="primary"
                      icon={<PlusOutlined />}
                      onClick={() => openCreateModal("service")}
                    >
                      Thêm tiện ích
                    </Button>
                  </div>
                  <Table
                    rowKey="id"
                    className="app-data-table"
                    scroll={{ x: "max-content" }}
                    loading={servicesQuery.isLoading}
                    dataSource={servicesQuery.data ?? []}
                    pagination={false}
                    columns={[
                      {
                        title: "Tên tiện ích",
                        dataIndex: "name",
                        key: "name",
                      },
                      {
                        title: "Biểu tượng",
                        dataIndex: "icon",
                        key: "icon",
                        width: 170,
                        align: "center",
                        render: (icon: string) => {
                          const opt = getServiceIconOption(icon);
                          return <Tag icon={opt.icon}>{opt.label}</Tag>;
                        },
                      },
                      {
                        title: "Trạng thái",
                        dataIndex: "isActive",
                        key: "isActive",
                        width: 120,
                        align: "center",
                        render: (val: boolean | undefined, record: ServiceItem) => (
                          <Switch
                            checked={val !== false}
                            onChange={(checked) =>
                              toggleService.mutate({ id: record.id, isActive: checked })
                            }
                          />
                        ),
                      },
                      {
                        title: "Thao tác",
                        key: "actions",
                        width: 110,
                        align: "left",
                        render: (_: unknown, record: ServiceItem) => (
                          <Space size={4}>
                            <Tooltip title="Chỉnh sửa">
                              <Button
                                type="text"
                                size="small"
                                icon={<EditOutlined />}
                                onClick={() => openEditService(record)}
                                aria-label="Chỉnh sửa"
                              />
                            </Tooltip>
                            <Tooltip title="Xóa">
                              <Button
                                type="text"
                                size="small"
                                danger
                                icon={<DeleteOutlined />}
                                onClick={() => confirmDeleteService(record)}
                                aria-label="Xóa"
                              />
                            </Tooltip>
                          </Space>
                        ),
                      },
                    ]}
                  />
                </>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        open={modalState !== null}
        centered
        destroyOnHidden
        title={
          modalState?.kind === "category"
            ? isEditing
              ? "Chỉnh sửa loại hình không gian"
              : "Thêm loại hình không gian"
            : isEditing
              ? "Chỉnh sửa tiện ích dịch vụ"
              : "Thêm tiện ích dịch vụ"
        }
        confirmLoading={isSubmitting}
        onCancel={closeModal}
        onOk={async () => {
          const values = await form.validateFields();
          if (modalState?.kind === "category") {
            const payload: Partial<CategoryItem> = {
              name: String(values.name ?? "").trim(),
              code: String(values.code ?? "").trim().toUpperCase(),
              typeUnit: String(values.typeUnit ?? "phòng").trim(),
              canHaveMultiRoom: Boolean(values.canHaveMultiRoom),
            };
            if (modalState.record) {
              updateCategory.mutate({ id: modalState.record.id, values: payload });
            } else {
              createCategory.mutate(payload);
            }
          } else if (modalState?.kind === "service") {
            const payload: Partial<ServiceItem> = {
              name: String(values.name ?? "").trim(),
              icon: String(values.icon ?? "star").trim() || "star",
            };
            if (modalState.record) {
              updateService.mutate({ id: modalState.record.id, values: payload });
            } else {
              createService.mutate(payload);
            }
          }
        }}
        okText={isEditing ? "Lưu thay đổi" : "Lưu"}
        cancelText="Hủy"
      >
        <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
          <Form.Item
            name="name"
            label="Tên hiển thị"
            rules={[{ required: true, whitespace: true, message: "Vui lòng nhập tên" }]}
          >
            <Input />
          </Form.Item>
          {modalState?.kind === "category" ? (
            <>
              <Form.Item
                name="code"
                label="Mã loại hình"
                rules={[{ required: true, whitespace: true, message: "Vui lòng nhập mã" }]}
              >
                <Input placeholder="Ví dụ: BOUTIQUE" />
              </Form.Item>
              <Form.Item name="typeUnit" label="Đơn vị thuê" initialValue="phòng">
                <Input />
              </Form.Item>
              <Form.Item
                name="canHaveMultiRoom"
                label="Cho phép nhiều phòng"
                valuePropName="checked"
                initialValue={true}
              >
                <Switch checkedChildren="Có" unCheckedChildren="Không" />
              </Form.Item>
            </>
          ) : (
            <Form.Item name="icon" label="Biểu tượng" initialValue="star">
              <ServiceIconPicker />
            </Form.Item>
          )}
        </Form>
      </Modal>
    </Space>
  );
}

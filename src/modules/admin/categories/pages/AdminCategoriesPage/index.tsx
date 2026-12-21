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
} from "antd";
import { PlusOutlined, TagsOutlined } from "@ant-design/icons";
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

export function AdminCategoriesPage() {
  const { message } = AntdApp.useApp();
  const queryClient = useQueryClient();
  const [modalType, setModalType] = useState<"category" | "service" | null>(null);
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

  const createCategory = useMutation({
    mutationFn: async (values: Partial<CategoryItem>) =>
      axiosClient.post("/locations/location-types", values),
    onSuccess: () => {
      message.success("Đã thêm loại hình không gian mới.");
      void queryClient.invalidateQueries({ queryKey: ["admin", "location-types"] });
      setModalType(null);
      form.resetFields();
    },
  });

  const createService = useMutation({
    mutationFn: async (values: Partial<ServiceItem>) =>
      axiosClient.post("/services", values),
    onSuccess: () => {
      message.success("Đã thêm tiện ích dịch vụ mới.");
      void queryClient.invalidateQueries({ queryKey: ["admin", "services"] });
      setModalType(null);
      form.resetFields();
    },
  });

  const toggleCategory = useMutation({
    mutationFn: async ({ id, isActive }: { id: number; isActive: boolean }) =>
      axiosClient.patch(`/locations/location-types/${id}`, { isActive }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "location-types"] });
    },
  });

  const toggleService = useMutation({
    mutationFn: async ({ id, isActive }: { id: number; isActive: boolean }) =>
      axiosClient.patch(`/services/${id}`, { isActive }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "services"] });
    },
  });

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
                      onClick={() => setModalType("category")}
                    >
                      Thêm loại hình
                    </Button>
                  </div>
                  <Table
                    rowKey="id"
                    loading={categoriesQuery.isLoading}
                    dataSource={categoriesQuery.data ?? []}
                    pagination={false}
                    columns={[
                      { title: "Tên loại hình", dataIndex: "name", key: "name" },
                      {
                        title: "Mã",
                        dataIndex: "code",
                        key: "code",
                        render: (code: string) => <Tag color="blue">{code}</Tag>,
                      },
                      { title: "Đơn vị", dataIndex: "typeUnit", key: "typeUnit" },
                      {
                        title: "Nhiều phòng",
                        dataIndex: "canHaveMultiRoom",
                        key: "canHaveMultiRoom",
                        render: (val: boolean) => (val ? "Có" : "Không"),
                      },
                      {
                        title: "Trạng thái",
                        dataIndex: "isActive",
                        key: "isActive",
                        render: (val: boolean | undefined, record: CategoryItem) => (
                          <Switch
                            checked={val !== false}
                            onChange={(checked) =>
                              toggleCategory.mutate({ id: record.id, isActive: checked })
                            }
                          />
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
                      onClick={() => setModalType("service")}
                    >
                      Thêm tiện ích
                    </Button>
                  </div>
                  <Table
                    rowKey="id"
                    loading={servicesQuery.isLoading}
                    dataSource={servicesQuery.data ?? []}
                    pagination={false}
                    columns={[
                      { title: "Tên tiện ích", dataIndex: "name", key: "name" },
                      {
                        title: "Biểu tượng",
                        dataIndex: "icon",
                        key: "icon",
                        render: (icon: string) => <Tag>{icon || "star"}</Tag>,
                      },
                      {
                        title: "Trạng thái",
                        dataIndex: "isActive",
                        key: "isActive",
                        render: (val: boolean | undefined, record: ServiceItem) => (
                          <Switch
                            checked={val !== false}
                            onChange={(checked) =>
                              toggleService.mutate({ id: record.id, isActive: checked })
                            }
                          />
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
        open={modalType !== null}
        title={modalType === "category" ? "Thêm loại hình mới" : "Thêm tiện ích mới"}
        onCancel={() => {
          setModalType(null);
          form.resetFields();
        }}
        onOk={async () => {
          const values = await form.validateFields();
          if (modalType === "category") {
            createCategory.mutate(values);
          } else {
            createService.mutate(values);
          }
        }}
        okText="Lưu"
        cancelText="Hủy"
      >
        <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
          <Form.Item
            name="name"
            label="Tên hiển thị"
            rules={[{ required: true, message: "Vui lòng nhập tên" }]}
          >
            <Input />
          </Form.Item>
          {modalType === "category" ? (
            <>
              <Form.Item
                name="code"
                label="Mã loại hình"
                rules={[{ required: true, message: "Vui lòng nhập mã" }]}
              >
                <Input placeholder="Ví dụ: BOUTIQUE" />
              </Form.Item>
              <Form.Item name="typeUnit" label="Đơn vị thuê" initialValue="phòng">
                <Input />
              </Form.Item>
            </>
          ) : (
            <Form.Item name="icon" label="Mã icon" initialValue="star">
              <Input />
            </Form.Item>
          )}
        </Form>
      </Modal>
    </Space>
  );
}

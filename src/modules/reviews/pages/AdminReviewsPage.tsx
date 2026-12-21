import { useState } from "react";
import {
  App as AntdApp,
  Button,
  Card,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Typography,
} from "antd";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { PageHeader } from "@shared/components";
import { axiosClient } from "@shared/services";
import { locationApi as adminLocationApi } from "@modules/admin/locations/api";
import { LocationReviewsPanel } from "../components/LocationReviewsPanel";

interface ReviewReportItem {
  id: number;
  reviewId: number;
  reporterId: number;
  reason: string;
  status: "PENDING" | "RESOLVED" | "DISMISSED";
  resolvedNote?: string | null;
  createdAt: string;
  reviewComment?: string | null;
  reviewRating?: number | null;
  reviewIsHidden?: number | boolean | null;
}

const REPORT_STATUS_META: Record<
  ReviewReportItem["status"],
  { label: string; color: string }
> = {
  PENDING: { label: "Chờ xử lý", color: "gold" },
  RESOLVED: { label: "Đã xử lý", color: "green" },
  DISMISSED: { label: "Đã bỏ qua", color: "default" },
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

export function AdminReviewsPage() {
  const { message } = AntdApp.useApp();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const locationsQuery = useQuery({
    queryKey: ["admin", "reviews", "locations"],
    queryFn: () =>
      adminLocationApi.getAllLocations({
        page: 1,
        limit: 50,
        sortBy: "createdAt",
        sortOrder: "DESC",
      }),
  });

  const reportsQuery = useQuery({
    queryKey: ["admin", "review-reports", statusFilter],
    queryFn: async () => {
      const { data } = await axiosClient.get<{ data: ReviewReportItem[] }>(
        "/admin/review-reports",
        {
          params:
            statusFilter !== "ALL"
              ? { status: statusFilter, page: 1, limit: 50 }
              : { page: 1, limit: 50 },
        },
      );
      return Array.isArray(data?.data) ? data.data : [];
    },
  });

  const resolveReport = useMutation({
    mutationFn: async ({
      id,
      status,
      hideReview,
    }: {
      id: number;
      status: "RESOLVED" | "DISMISSED";
      hideReview: boolean;
    }) =>
      axiosClient.patch(`/admin/review-reports/${id}`, {
        status,
        hideReview,
      }),
    onSuccess: (_, variables) => {
      message.success(
        variables.status === "RESOLVED"
          ? "Đã xử lý báo cáo và ẩn đánh giá vi phạm."
          : "Đã bỏ qua báo cáo đánh giá.",
      );
      void queryClient.invalidateQueries({
        queryKey: ["admin", "review-reports"],
      });
    },
    onError: (error: unknown) => {
      message.error(extractApiError(error, "Không thể xử lý báo cáo đánh giá."));
    },
  });

  return (
    <div>
      <PageHeader
        title="Kiểm duyệt đánh giá"
        description="Xử lý hàng đợi báo cáo vi phạm và xem danh sách đánh giá theo địa điểm"
      />
      <Tabs
        items={[
          {
            key: "reports",
            label: "Báo cáo vi phạm",
            children: (
              <Card>
                <div style={{ marginBottom: 16 }}>
                  <Select
                    value={statusFilter}
                    onChange={setStatusFilter}
                    style={{ width: 180 }}
                    options={[
                      { value: "ALL", label: "Tất cả trạng thái" },
                      { value: "PENDING", label: "Chờ xử lý" },
                      { value: "RESOLVED", label: "Đã xử lý" },
                      { value: "DISMISSED", label: "Đã bỏ qua" },
                    ]}
                  />
                </div>
                <Table<ReviewReportItem>
                  rowKey="id"
                  className="app-data-table"
                  scroll={{ x: "max-content" }}
                  loading={reportsQuery.isLoading}
                  dataSource={reportsQuery.data ?? []}
                  pagination={{ pageSize: 10 }}
                  columns={[
                    {
                      title: "Mã báo cáo",
                      dataIndex: "id",
                      key: "id",
                      width: 110,
                      render: (id: number) => (
                        <Typography.Text className="tabular-nums">
                          #{id}
                        </Typography.Text>
                      ),
                    },
                    {
                      title: "Nội dung đánh giá",
                      key: "review",
                      render: (_, r) => (
                        <div>
                          <div>{r.reviewComment || "(Không có nội dung)"}</div>
                          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                            Mã đánh giá #{r.reviewId}
                            {r.reviewRating ? ` · ${r.reviewRating} sao` : ""}
                            {r.reviewIsHidden ? " · Đã ẩn" : ""}
                          </Typography.Text>
                        </div>
                      ),
                    },
                    {
                      title: "Lý do báo cáo",
                      dataIndex: "reason",
                      key: "reason",
                      width: 220,
                    },
                    {
                      title: "Thời gian",
                      dataIndex: "createdAt",
                      key: "createdAt",
                      width: 150,
                      render: (val: string) => (
                        <span className="tabular-nums">
                          {val ? dayjs(val).format("DD/MM/YYYY HH:mm") : "-"}
                        </span>
                      ),
                    },
                    {
                      title: "Trạng thái",
                      dataIndex: "status",
                      key: "status",
                      width: 120,
                      align: "center",
                      render: (status: ReviewReportItem["status"]) => {
                        const meta =
                          REPORT_STATUS_META[status] ??
                          REPORT_STATUS_META.PENDING;
                        return <Tag color={meta.color}>{meta.label}</Tag>;
                      },
                    },
                    {
                      title: "Thao tác",
                      key: "actions",
                      width: 200,
                      render: (_, r) =>
                        r.status === "PENDING" ? (
                          <Space size={6}>
                            <Button
                              size="small"
                              type="primary"
                              danger
                              loading={resolveReport.isPending}
                              onClick={() =>
                                resolveReport.mutate({
                                  id: r.id,
                                  status: "RESOLVED",
                                  hideReview: true,
                                })
                              }
                            >
                              Ẩn &amp; xử lý
                            </Button>
                            <Button
                              size="small"
                              loading={resolveReport.isPending}
                              onClick={() =>
                                resolveReport.mutate({
                                  id: r.id,
                                  status: "DISMISSED",
                                  hideReview: false,
                                })
                              }
                            >
                              Bỏ qua
                            </Button>
                          </Space>
                        ) : null,
                    },
                  ]}
                />
              </Card>
            ),
          },
          {
            key: "by-location",
            label: "Đánh giá theo địa điểm",
            children: (
              <LocationReviewsPanel
                mode="admin"
                locations={locationsQuery.data?.data ?? []}
                isLoadingLocations={locationsQuery.isLoading}
                isErrorLocations={locationsQuery.isError}
              />
            ),
          },
        ]}
      />
    </div>
  );
}

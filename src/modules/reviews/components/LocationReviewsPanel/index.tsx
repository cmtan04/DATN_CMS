import { useState } from "react";
import {
  Alert,
  Avatar,
  Button,
  Card,
  Empty,
  Form,
  Input,
  Modal,
  Rate,
  Select,
  Space,
  Statistic,
  Switch,
  Table,
  Tag,
  Typography,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  EyeInvisibleOutlined,
  EyeOutlined,
  FlagOutlined,
  MessageOutlined,
  StarFilled,
} from "@ant-design/icons";
import dayjs from "dayjs";
import type { LocationListItem } from "@shared/types";
import {
  useLocationReviewsQuery,
  useReplyReviewMutation,
  useReportReviewMutation,
  useUpdateReviewVisibilityMutation,
} from "../../hooks/useLocationReviews";
import type { LocationReviewItem } from "../../types/review.types";

interface LocationReviewsPanelProps {
  mode: "owner" | "admin";
  locations: LocationListItem[];
  isLoadingLocations: boolean;
  isErrorLocations: boolean;
  /** Shown first instead of the newest location. */
  initialLocationName?: string | null;
}

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export function LocationReviewsPanel({
  mode,
  locations,
  isLoadingLocations,
  isErrorLocations,
  initialLocationName,
}: LocationReviewsPanelProps) {
  const [selectedLocationId, setSelectedLocationId] = useState<
    number | undefined
  >(undefined);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [ratingFilter, setRatingFilter] = useState<number | "ALL">("ALL");
  const [replyFilter, setReplyFilter] = useState<"ALL" | "UNREPLIED" | "REPLIED">(
    "ALL",
  );
  const [replyTarget, setReplyTarget] = useState<LocationReviewItem | null>(
    null,
  );
  const [reportTarget, setReportTarget] = useState<LocationReviewItem | null>(
    null,
  );
  const [replyForm] = Form.useForm<{ ownerReply: string }>();
  const [reportForm] = Form.useForm<{ reason: string }>();

  const activeLocationId = 
    selectedLocationId ??
    (locations.find(({ name }) => name === initialLocationName) ?? locations[0])
      ?.id;
  const query = {
    page,
    limit,
    ...(ratingFilter !== "ALL" ? { rating: ratingFilter } : {}),
    ...(replyFilter === "REPLIED"
      ? { hasReply: true }
      : replyFilter === "UNREPLIED"
        ? { hasReply: false }
        : {}),
  };

  const reviewsQuery = useLocationReviewsQuery(activeLocationId, query);
  const replyMutation = useReplyReviewMutation(activeLocationId, query);
  const reportMutation = useReportReviewMutation();
  const visibilityMutation = useUpdateReviewVisibilityMutation(
    activeLocationId,
    query,
  );

  const items = reviewsQuery.data?.items ?? [];
  const breakdown = reviewsQuery.data?.ratingBreakdown;

  const openReportModal = (review: LocationReviewItem) => {
    setReportTarget(review);
    reportForm.resetFields();
  };

  const closeReportModal = () => {
    setReportTarget(null);
    reportForm.resetFields();
  };

  const handleSubmitReport = async (values: { reason: string }) => {
    if (!reportTarget) return;
    await reportMutation.mutateAsync({
      reviewId: reportTarget.id,
      reason: values.reason.trim(),
    });
    closeReportModal();
  };

  const openReplyModal = (review: LocationReviewItem) => {
    setReplyTarget(review);
    replyForm.setFieldsValue({ ownerReply: review.ownerReply ?? "" });
  };

  const closeReplyModal = () => {
    setReplyTarget(null);
    replyForm.resetFields();
  };

  const handleSubmitReply = async (values: { ownerReply: string }) => {
    if (!replyTarget) return;
    await replyMutation.mutateAsync({
      reviewId: replyTarget.id,
      ownerReply: values.ownerReply.trim(),
    });
    closeReplyModal();
  };

  const columns: ColumnsType<LocationReviewItem> = [
    {
      title: "Khách hàng",
      key: "user",
      width: 220,
      render: (_, record) => {
        const displayName = record.userFullName || `Khách #${record.userId}`;
        return (
          <div className="table-media-cell" style={{ minWidth: 180 }}>
            <Avatar
              size={36}
              src={record.userAvatarUrl ?? undefined}
              className="table-media-cell__avatar--initials"
            >
              {getInitials(displayName)}
            </Avatar>
            <div className="table-media-cell__content">
              <Typography.Text
                className="table-media-cell__title"
                ellipsis={{ tooltip: displayName }}
              >
                {displayName}
              </Typography.Text>
              <Typography.Text
                className="table-media-cell__subtitle tabular-nums"
                type="secondary"
              >
                Đơn #{record.bookingId}
              </Typography.Text>
            </div>
          </div>
        );
      },
    },
    {
      title: "Đánh giá",
      key: "rating",
      width: 155,
      render: (_, record) => (
        <Space direction="vertical" size={2}>
          <Rate disabled value={record.rating} style={{ fontSize: 14 }} />
          <Typography.Text
            type="secondary"
            className="tabular-nums"
            style={{ fontSize: 12 }}
          >
            {dayjs(record.createdAt).format("DD/MM/YYYY HH:mm")}
          </Typography.Text>
        </Space>
      ),
    },
    {
      title: "Nội dung & Phản hồi",
      key: "comment",
      render: (_, record) => (
        <Space direction="vertical" size={6} style={{ width: "100%" }}>
          <Typography.Text>
            {record.comment || (
              <Typography.Text type="secondary">
                (Không có nhận xét)
              </Typography.Text>
            )}
          </Typography.Text>
          {record.ownerReply ? (
            <div
              style={{
                padding: "8px 12px",
                borderRadius: 8,
                background: "var(--cms-surface-subtle)",
                borderLeft: "3px solid var(--cms-accent)",
              }}
            >
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                Phản hồi của chủ cơ sở
                {record.repliedAt
                  ? ` · ${dayjs(record.repliedAt).format("DD/MM/YYYY HH:mm")}`
                  : ""}
                :
              </Typography.Text>
              <div>
                <Typography.Text>{record.ownerReply}</Typography.Text>
              </div>
            </div>
          ) : null}
        </Space>
      ),
    },
    {
      title: "Hiển thị",
      dataIndex: "isHidden",
      key: "isHidden",
      width: 120,
      align: "center",
      render: (isHidden: boolean) =>
        isHidden ? (
          <Tag icon={<EyeInvisibleOutlined />} color="red">
            Đã ẩn
          </Tag>
        ) : (
          <Tag icon={<EyeOutlined />} color="green">
            Đang hiện
          </Tag>
        ),
    },
    {
      title: "Thao tác",
      key: "actions",
      width: 145,
      align: "left",
      render: (_, record) =>
        mode === "owner" ? (
          <Space size={4} wrap>
            <Button
              type={record.ownerReply ? "default" : "primary"}
              size="small"
              icon={<MessageOutlined />}
              onClick={() => openReplyModal(record)}
            >
              {record.ownerReply ? "Sửa phản hồi" : "Phản hồi"}
            </Button>
            <Button
              danger
              size="small"
              icon={<FlagOutlined />}
              onClick={() => openReportModal(record)}
            >
              Báo cáo
            </Button>
          </Space>
        ) : (
          <Space>
            <Switch
              checked={!record.isHidden}
              loading={visibilityMutation.isPending}
              checkedChildren="Hiện"
              unCheckedChildren="Ẩn"
              onChange={(checked) =>
                visibilityMutation.mutate({
                  reviewId: record.id,
                  isHidden: !checked,
                })
              }
            />
          </Space>
        ),
    },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: "100%" }}>
      <Card>
        <Space
          wrap
          size={24}
          style={{ width: "100%", justifyContent: "space-between" }}
        >
          <Space direction="vertical" size={4}>
            <Typography.Text type="secondary">Chọn địa điểm</Typography.Text>
            <Select
              style={{ minWidth: 320 }}
              loading={isLoadingLocations}
              value={activeLocationId}
              placeholder="Chọn địa điểm để xem đánh giá"
              showSearch
              optionFilterProp="label"
              onChange={(val) => {
                setSelectedLocationId(val);
                setPage(1);
              }}
              options={locations.map((loc) => ({
                value: loc.id,
                label: loc.name,
              }))}
            />
          </Space>

          <Space wrap size={12} align="end">
            <Space direction="vertical" size={4}>
              <Typography.Text type="secondary">Số sao</Typography.Text>
              <Select
                style={{ width: 140 }}
                value={ratingFilter}
                onChange={(val) => {
                  setRatingFilter(val);
                  setPage(1);
                }}
                options={[
                  { value: "ALL", label: "Tất cả sao" },
                  { value: 5, label: "5 sao" },
                  { value: 4, label: "4 sao" },
                  { value: 3, label: "3 sao" },
                  { value: 2, label: "2 sao" },
                  { value: 1, label: "1 sao" },
                ]}
              />
            </Space>
            <Space direction="vertical" size={4}>
              <Typography.Text type="secondary">Phản hồi</Typography.Text>
              <Select
                style={{ width: 160 }}
                value={replyFilter}
                onChange={(val) => {
                  setReplyFilter(val);
                  setPage(1);
                }}
                options={[
                  { value: "ALL", label: "Tất cả" },
                  { value: "UNREPLIED", label: "Chưa phản hồi" },
                  { value: "REPLIED", label: "Đã phản hồi" },
                ]}
              />
            </Space>
          </Space>

          {reviewsQuery.data ? (
            <Space size={24} wrap>
              <Statistic
                title="Điểm trung bình"
                value={reviewsQuery.data.averageRating}
                precision={2}
                prefix={<StarFilled style={{ color: "var(--cms-warning)" }} />}
                suffix="/ 5"
              />
              <Statistic
                title="Tổng đánh giá hiển thị"
                value={reviewsQuery.data.total}
              />
              {breakdown ? (
                <Space size={6} wrap>
                  {[5, 4, 3, 2, 1].map((star) => (
                    <Tag key={star} className="tabular-nums">
                      {star}★: {breakdown[String(star)] ?? 0}
                    </Tag>
                  ))}
                </Space>
              ) : null}
            </Space>
          ) : null}
        </Space>
      </Card>

      <Card>
        {isErrorLocations ? (
          <Alert
            type="error"
            message="Không thể tải danh sách địa điểm."
            showIcon
          />
        ) : !activeLocationId && !isLoadingLocations ? (
          <Empty description="Chưa có địa điểm nào để hiển thị đánh giá." />
        ) : reviewsQuery.isError ? (
          <Alert
            type="error"
            message="Không thể tải danh sách đánh giá."
            showIcon
          />
        ) : (
          <Table<LocationReviewItem>
            rowKey="id"
            className="app-data-table"
            scroll={{ x: "max-content" }}
            columns={columns}
            dataSource={items}
            loading={reviewsQuery.isLoading || isLoadingLocations}
            locale={{ emptyText: "Chưa có đánh giá nào cho địa điểm này." }}
            pagination={{
              current: page,
              pageSize: limit,
              total: reviewsQuery.data?.total ?? 0,
              showSizeChanger: true,
              onChange: (nextPage, nextSize) => {
                setPage(nextPage);
                setLimit(nextSize);
              },
            }}
          />
        )}
      </Card>

      <Modal
        open={Boolean(replyTarget)}
        title="Phản hồi đánh giá khách hàng"
        onCancel={closeReplyModal}
        onOk={() => replyForm.submit()}
        okText="Gửi phản hồi"
        cancelText="Hủy"
        confirmLoading={replyMutation.isPending}
        destroyOnHidden
      >
        {replyTarget ? (
          <Space direction="vertical" size={12} style={{ width: "100%" }}>
            <Typography.Text type="secondary">
              Đánh giá từ{" "}
              <Typography.Text strong>
                {replyTarget.userFullName || `Khách #${replyTarget.userId}`}
              </Typography.Text>
              : &ldquo;{replyTarget.comment || "(Không có nhận xét)"}&rdquo;
            </Typography.Text>
            <Form
              form={replyForm}
              layout="vertical"
              onFinish={handleSubmitReply}
            >
              <Form.Item
                name="ownerReply"
                label="Nội dung phản hồi"
                rules={[
                  {
                    required: true,
                    whitespace: true,
                    message: "Vui lòng nhập nội dung phản hồi",
                  },
                ]}
              >
                <Input.TextArea
                  rows={4}
                  maxLength={2000}
                  showCount
                  placeholder="Cảm ơn bạn đã ghé thăm và đánh giá..."
                />
              </Form.Item>
            </Form>
          </Space>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(reportTarget)}
        title="Báo cáo đánh giá vi phạm"
        onCancel={closeReportModal}
        onOk={() => reportForm.submit()}
        okText="Gửi báo cáo"
        okButtonProps={{ danger: true }}
        cancelText="Hủy"
        confirmLoading={reportMutation.isPending}
        destroyOnHidden
      >
        <Form
          form={reportForm}
          layout="vertical"
          onFinish={handleSubmitReport}
        >
          <Form.Item
            name="reason"
            label="Lý do báo cáo"
            rules={[
              {
                required: true,
                whitespace: true,
                message: "Vui lòng nhập lý do báo cáo",
              },
            ]}
          >
            <Input.TextArea
              rows={4}
              maxLength={500}
              showCount
              placeholder="Mô tả nội dung vi phạm hoặc spam..."
            />
          </Form.Item>
        </Form>
      </Modal>
    </Space>
  );
}

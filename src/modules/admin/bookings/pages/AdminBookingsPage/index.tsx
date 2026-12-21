import { useCallback, useState } from "react";
import { Alert, Card, Descriptions, Drawer, Space, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { PageHeader, DataTable, DataToolbar } from "@shared/components";
import type { LocationRecord } from "@shared/types";
import { formatCurrency, statusColor, statusLabel } from "@shared/utils";
import { useAdminBookings } from "../../hooks";
import "./styles.scss";

export function AdminBookingsPage() {
  const [selectedBooking, setSelectedBooking] = useState<LocationRecord | null>(
    null,
  );

  const handleView = useCallback((record: LocationRecord) => {
    setSelectedBooking(record);
  }, []);

  const {
    toolbarConfig,
    columns,
    keyword,
    filterValues,
    sortBy,
    sortOrder,
    handleSearchChange,
    handleFilterChange,
    handleSortChange,
    handlePaginationChange,
    bookingsQuery,
  } = useAdminBookings({ onView: handleView });

  return (
    <div className="admin-bookings-page">
      <PageHeader
        title="Quản lý đặt phòng"
        description="Theo dõi toàn bộ đơn đặt phòng và trạng thái thanh toán trên hệ thống"
      />

      <Card className="admin-bookings-page__card">
        <DataToolbar
          config={toolbarConfig}
          keyword={keyword}
          filterValues={filterValues}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSearchChange={handleSearchChange}
          onFilterChange={handleFilterChange}
          onSortChange={handleSortChange}
        />

        {bookingsQuery.isError ? (
          <Alert
            type="error"
            message="Không thể tải danh sách đặt phòng."
            showIcon
          />
        ) : (
          <DataTable
            columns={columns}
            records={bookingsQuery.data?.data ?? []}
            paginatedMeta={bookingsQuery.data?.meta}
            isLoading={bookingsQuery.isLoading}
            onTableChange={handlePaginationChange}
          />
        )}
      </Card>

      <Drawer
        open={Boolean(selectedBooking)}
        onClose={() => setSelectedBooking(null)}
        title="Chi tiết đơn đặt phòng"
        width={460}
      >
        {selectedBooking ? (
          <Space orientation="vertical" size={16} style={{ width: "100%" }}>
            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="Mã đơn / Khách">
                <Typography.Text strong className="tabular-nums">
                  {selectedBooking.title}
                </Typography.Text>
              </Descriptions.Item>
              <Descriptions.Item label="Địa điểm">
                {selectedBooking.locationName || selectedBooking.subtitle || "-"}
              </Descriptions.Item>
              <Descriptions.Item label="Chủ phòng / Phụ trách">
                {selectedBooking.owner || "-"}
              </Descriptions.Item>
              <Descriptions.Item label="Hình thức">
                <Tag
                  color={
                    selectedBooking.bookingType === "HOURLY" ? "blue" : "purple"
                  }
                >
                  {selectedBooking.bookingType === "HOURLY"
                    ? "Theo giờ"
                    : "Theo đêm"}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Khung giờ nhận / trả">
                <span className="tabular-nums">
                  {selectedBooking.startTime && selectedBooking.endTime
                    ? `${dayjs(selectedBooking.startTime).format("DD/MM/YYYY HH:mm")} → ${dayjs(selectedBooking.endTime).format("DD/MM/YYYY HH:mm")}`
                    : selectedBooking.date
                      ? dayjs(selectedBooking.date).format("DD/MM/YYYY")
                      : "-"}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="Ngày đặt">
                <span className="tabular-nums">
                  {selectedBooking.date
                    ? dayjs(selectedBooking.date).format("DD/MM/YYYY HH:mm")
                    : "-"}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="Tổng tiền">
                <Typography.Text strong className="tabular-nums">
                  {selectedBooking.amount
                    ? formatCurrency(selectedBooking.amount)
                    : "-"}
                </Typography.Text>
              </Descriptions.Item>
              <Descriptions.Item label="Trạng thái">
                <Tag color={statusColor[selectedBooking.status] || "default"}>
                  {statusLabel[selectedBooking.status] || selectedBooking.status}
                </Tag>
              </Descriptions.Item>
            </Descriptions>
          </Space>
        ) : null}
      </Drawer>
    </div>
  );
}

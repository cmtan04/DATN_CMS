import { useMemo, useState } from "react";
import {
  Alert,
  Badge,
  Calendar,
  Card,
  Drawer,
  Empty,
  List,
  Segmented,
  Space,
  Spin,
  Tag,
  Typography,
} from "antd";
import type { Dayjs } from "dayjs";
import dayjs from "dayjs";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { PageHeader } from "@shared/components";
import { axiosClient, cmsMockService } from "@shared/services";
import { isMockModeEnabled } from "@shared/services/mock/mockConfig";
import type { BookingType, LocationRecord } from "@shared/types";
import {
  formatCurrency,
  statusColor,
  statusLabel,
  toRecordStatus,
} from "@shared/utils";
import { useAuth } from "@modules/auth/hooks";
import { getUserOwnerId } from "@modules/auth/utils/role";
import "./styles.scss";

type BookingTypeFilter = "ALL" | BookingType;

const isBookingOnDate = (booking: LocationRecord, target: Dayjs): boolean => {
  const start = booking.startTime ? dayjs(booking.startTime) : dayjs(booking.date);
  const end = booking.endTime ? dayjs(booking.endTime) : start;
  if (!start.isValid()) return false;

  const dayStart = target.startOf("day");
  const bookingStartDay = start.startOf("day");
  const bookingEndDay = (end.isValid() ? end : start).startOf("day");

  return !dayStart.isBefore(bookingStartDay) && !dayStart.isAfter(bookingEndDay);
};

const formatBookingTimeWindow = (booking: LocationRecord): string => {
  if (!booking.startTime || !booking.endTime) {
    return booking.date ? dayjs(booking.date).format("DD/MM/YYYY") : "-";
  }
  const start = dayjs(booking.startTime);
  const end = dayjs(booking.endTime);
  if (start.isSame(end, "day")) {
    return `${start.format("HH:mm")} - ${end.format("HH:mm")}`;
  }
  return `${start.format("DD/MM HH:mm")} → ${end.format("DD/MM HH:mm")}`;
};

export function OwnerCalendarPage() {
  const { user } = useAuth();
  const ownerId = getUserOwnerId(user);
  const [bookingTypeFilter, setBookingTypeFilter] =
    useState<BookingTypeFilter>("ALL");
  const [selectedDate, setSelectedDate] = useState<Dayjs | null>(null);

  const [viewDate, setViewDate] = useState<Dayjs>(() => dayjs());
  // The grid shows six weeks: up to 6 days before the month, 41 after its 1st.
  const firstDay = viewDate.startOf("month");
  const fromDate = firstDay.subtract(6, "day").format("YYYY-MM-DD");
  const toDate = firstDay.add(41, "day").format("YYYY-MM-DD");

  const mockEnabled = isMockModeEnabled();

  const bookingsQuery = useQuery<LocationRecord[]>({
    queryKey: [
      "owner",
      "calendar",
      "bookings",
      mockEnabled ? "mock" : "live",
      ownerId,
      fromDate,
    ],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      if (mockEnabled) {
        return cmsMockService.listRecords({
          section: "bookings",
          role: "owner",
          ownerId,
          page: 1,
          limit: 100,
          sortBy: "date",
          sortOrder: "DESC",
          locationTypeId: "",
        });
      }
      const { data } = await axiosClient.get<{
        locations: Array<{ id: number; name: string }>;
        bookings: Array<{
          id: number;
          bookingCode: string;
          locationId: number;
          bookingType: BookingType;
          startDate: string;
          endDate: string;
          startTime?: string | null;
          endTime?: string | null;
          roomNumber: number;
          status: number;
        }>;
      }>("/owner/calendar", { params: { fromDate, toDate } });
      const locMap = new Map(data.locations.map((l) => [l.id, l.name]));
      return data.bookings.map((b) => ({
        id: String(b.id),
        title: `${b.bookingCode} - ${locMap.get(b.locationId) ?? `#${b.locationId}`}`,
        subtitle: `${b.roomNumber} phòng`,
        owner: "",
        locationName: locMap.get(b.locationId),
        status: toRecordStatus(b.status),
        bookingType: b.bookingType,
        date: b.startDate,
        startTime: b.startTime ?? b.startDate,
        endTime: b.endTime ?? b.endDate,
      }));
    },
  });

  const filteredBookings = useMemo(() => {
    const items = bookingsQuery.data ?? [];
    if (bookingTypeFilter === "ALL") return items;
    return items.filter(
      (item) => (item.bookingType ?? "NIGHTLY") === bookingTypeFilter,
    );
  }, [bookingsQuery.data, bookingTypeFilter]);

  const selectedDateBookings = useMemo(() => {
    if (!selectedDate) return [];
    return filteredBookings.filter((b) => isBookingOnDate(b, selectedDate));
  }, [filteredBookings, selectedDate]);

  const dateCellRender = (value: Dayjs) => {
    const dayBookings = filteredBookings.filter((b) =>
      isBookingOnDate(b, value),
    );
    if (dayBookings.length === 0) return null;

    const visible = dayBookings.slice(0, 2);
    const remaining = dayBookings.length - visible.length;

    return (
      <ul className="owner-calendar-page__events">
        {visible.map((booking) => {
          const isHourly = booking.bookingType === "HOURLY";
          const isCheckedIn = booking.status === "checked_in";
          const badgeStatus =
            booking.status === "pending"
              ? "warning"
              : isCheckedIn
                ? "processing"
                : isHourly
                  ? "processing"
                  : "success";
          const baseLabel = isHourly
            ? `${formatBookingTimeWindow(booking)} ${booking.title}`
            : booking.title;
          const label = isCheckedIn ? `[Đã check-in] ${baseLabel}` : baseLabel;

          return (
            <li key={booking.id} className="owner-calendar-page__event-item">
              <Badge
                status={badgeStatus}
                color={isCheckedIn ? "#0891b2" : undefined}
                text={label}
              />
            </li>
          );
        })}
        {remaining > 0 ? (
          <li className="owner-calendar-page__event-more">
            +{remaining} đơn khác
          </li>
        ) : null}
      </ul>
    );
  };

  return (
    <div className="owner-calendar-page">
      <PageHeader
        title="Xem lịch đặt phòng"
        description="Theo dõi lịch đặt theo giờ (HOURLY) và theo đêm (NIGHTLY) tại các cơ sở của bạn"
        extra={
          <Segmented
            value={bookingTypeFilter}
            onChange={(val) => setBookingTypeFilter(val as BookingTypeFilter)}
            options={[
              { label: "Tất cả", value: "ALL" },
              { label: "Theo giờ (HOURLY)", value: "HOURLY" },
              { label: "Theo đêm (NIGHTLY)", value: "NIGHTLY" },
            ]}
          />
        }
      />

      <Card className="owner-calendar-page__card">
        {bookingsQuery.isError ? (
          <Alert
            type="error"
            message="Không thể tải dữ liệu lịch đặt phòng."
            showIcon
          />
        ) : null}
        <Spin
          spinning={bookingsQuery.isLoading || bookingsQuery.isPlaceholderData}
        >
          <Calendar
            value={viewDate}
            onPanelChange={setViewDate}
            cellRender={(current, info) =>
              info.type === "date" ? dateCellRender(current) : null
            }
            onSelect={(date, info) => {
              setViewDate(date);
              if (info.source === "date") {
                setSelectedDate(date);
              }
            }}
          />
        </Spin>
      </Card>

      <Drawer
        open={Boolean(selectedDate)}
        onClose={() => setSelectedDate(null)}
        title={
          selectedDate
            ? `Lịch đặt ngày ${selectedDate.format("DD/MM/YYYY")}`
            : "Chi tiết lịch đặt"
        }
        width={480}
      >
        {selectedDateBookings.length === 0 ? (
          <Empty
            description={
              bookingsQuery.isError
                ? "Không thể tải dữ liệu lịch đặt phòng."
                : bookingsQuery.isLoading || bookingsQuery.isPlaceholderData
                  ? "Đang tải lịch đặt phòng..."
                  : "Không có đơn đặt chỗ nào trong ngày này."
            }
          />
        ) : (
          <List
            dataSource={selectedDateBookings}
            renderItem={(booking) => {
              const isHourly = booking.bookingType === "HOURLY";
              return (
                <List.Item>
                  <div className="owner-calendar-page__drawer-item">
                    <Space wrap>
                      <Tag color={isHourly ? "blue" : "purple"}>
                        {isHourly ? "Theo giờ" : "Theo đêm"}
                      </Tag>
                      <Tag
                        color={
                          statusColor[
                            booking.status as keyof typeof statusColor
                          ] || "default"
                        }
                      >
                        {statusLabel[
                          booking.status as keyof typeof statusLabel
                        ] || booking.status}
                      </Tag>
                    </Space>
                    <Typography.Text strong>{booking.title}</Typography.Text>
                    <Typography.Text type="secondary">
                      {booking.locationName || booking.subtitle}
                    </Typography.Text>
                    <Space split="•">
                      <Typography.Text>
                        Khung giờ: {formatBookingTimeWindow(booking)}
                      </Typography.Text>
                      {booking.amount ? (
                        <Typography.Text strong>
                          {formatCurrency(booking.amount)}
                        </Typography.Text>
                      ) : null}
                    </Space>
                  </div>
                </List.Item>
              );
            }}
          />
        )}
      </Drawer>
    </div>
  );
}

import { Badge, Calendar, Card } from "antd";
import type { Dayjs } from "dayjs";
import { PageHeader } from "@shared/components";
import "./styles.scss";

export function OwnerCalendarPage() {
  const dateCellRender = (value: Dayjs) => {
    // Example booking events on calendar
    const day = value.date();
    if (day % 4 === 0) {
      return <Badge status="success" text="Đã đặt: Phòng Luxury #102" />;
    }
    if (day % 7 === 0) {
      return <Badge status="warning" text="Chờ duyệt: Homestay Cát Bà" />;
    }
    return null;
  };

  return (
    <div className="owner-calendar-page">
      <PageHeader
        title="Xem lịch đặt phòng"
        description="Lịch trình phòng và trạng thái khách check-in / check-out theo thời gian thực"
      />

      <Card className="owner-calendar-page__card">
        <Calendar cellRender={dateCellRender} />
      </Card>
    </div>
  );
}

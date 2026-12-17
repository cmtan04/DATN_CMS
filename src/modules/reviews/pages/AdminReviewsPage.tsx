import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@shared/components";
import { locationApi as adminLocationApi } from "@modules/admin/locations/api";
import { LocationReviewsPanel } from "../components/LocationReviewsPanel";

export function AdminReviewsPage() {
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

  return (
    <div>
      <PageHeader
        title="Kiểm duyệt đánh giá"
        description="Xem danh sách đánh giá theo địa điểm và thực hiện ẩn/hiện nội dung vi phạm"
      />
      <LocationReviewsPanel
        mode="admin"
        locations={locationsQuery.data?.data ?? []}
        isLoadingLocations={locationsQuery.isLoading}
        isErrorLocations={locationsQuery.isError}
      />
    </div>
  );
}

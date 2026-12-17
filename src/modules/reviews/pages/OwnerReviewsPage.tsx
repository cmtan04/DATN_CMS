import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@shared/components";
import { locationsApi } from "@modules/owner/locations/api";
import { LocationReviewsPanel } from "../components/LocationReviewsPanel";

export function OwnerReviewsPage() {
  const locationsQuery = useQuery({
    queryKey: ["owner", "reviews", "locations"],
    queryFn: () =>
      locationsApi.listLocations({
        page: 1,
        limit: 50,
        sortBy: "createdAt",
        sortOrder: "DESC",
      }),
  });

  return (
    <div>
      <PageHeader
        title="Quản lý đánh giá"
        description="Theo dõi nhận xét của khách hàng và gửi phản hồi (ownerReply) theo từng địa điểm"
      />
      <LocationReviewsPanel
        mode="owner"
        locations={locationsQuery.data?.data ?? []}
        isLoadingLocations={locationsQuery.isLoading}
        isErrorLocations={locationsQuery.isError}
      />
    </div>
  );
}

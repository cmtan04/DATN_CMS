import { useQuery } from "@tanstack/react-query";
import { Space, Tabs, Tag } from "antd";
import { useSearchParams } from "react-router-dom";
import { PageHeader } from "@shared/components";
import {
  accountRequestsApi,
  locationRequestsApi,
  unlockRequestsKey,
} from "../../api";
import { AccountRequests } from "./AccountRequests";
import { LocationRequests } from "./LocationRequests";
import "./styles.scss";

const tabs = [
  { key: "locations", label: "Địa điểm", api: locationRequestsApi, Queue: LocationRequests },
  { key: "accounts", label: "Tài khoản", api: accountRequestsApi, Queue: AccountRequests },
];

function PendingCount({ name, api }: { name: string; api: (typeof tabs)[number]["api"] }) {
  const { data } = useQuery({
    queryKey: [...unlockRequestsKey, "count", name],
    queryFn: async () => (await api.list({ page: 1, limit: 1 })).pendingCount ?? null,
  });
  return typeof data === "number" ? (
    <Tag color="orange" className="tabular-nums unlock-requests-page__count">
      {data} đang chờ
    </Tag>
  ) : null;
}

export function AdminUnlockRequestsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const active = searchParams.get("tab") === "accounts" ? "accounts" : "locations";

  return (
    <Space orientation="vertical" size={16} style={{ width: "100%" }}>
      <PageHeader
        title="Yêu cầu mở khóa"
        description="Chủ cơ sở xin mở khóa địa điểm, người dùng xin mở khóa tài khoản."
      />
      <Tabs
        activeKey={active}
        // The search and the page of one kind mean nothing for the other.
        onChange={(key) => setSearchParams(key === "accounts" ? { tab: key } : {}, { replace: true })}
        items={tabs.map(({ key, label, api, Queue }) => ({
          key,
          label: (
            <>
              {label}
              <PendingCount name={key} api={api} />
            </>
          ),
          // Both read the same address, so only the open one may be there.
          children: key === active && <Queue />,
        }))}
      />
    </Space>
  );
}

import { ReloadOutlined } from "@ant-design/icons";
import { Button, Space, Typography } from "antd";
import { formatCurrency } from "@shared/utils";
import { channelProblem, useChannelBalance } from "../../api";

/** What is left in the account that automatic transfers are paid from. */
export function ChannelBalance() {
  const channel = useChannelBalance();
  const problem = channelProblem(channel);

  return (
    <Space size={4}>
      <Typography.Text type={problem ? "secondary" : undefined}>
        {problem ?? (
          <>
            Số dư kênh chi:{" "}
            <strong className="tabular-nums">
              {formatCurrency(channel.data?.balance ?? 0)}
            </strong>
          </>
        )}
      </Typography.Text>
      <Button
        type="text"
        size="small"
        icon={<ReloadOutlined />}
        loading={channel.isFetching}
        aria-label="Đọc lại số dư kênh chi"
        onClick={() => void channel.refetch()}
      />
    </Space>
  );
}

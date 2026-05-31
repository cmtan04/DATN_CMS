import { Input, Select, Space } from "antd";
import type { RecordStatus } from "../../../shared/types";
import { statusLabel } from "../../../shared/utils";

interface RecordsToolbarProps {
  status?: RecordStatus;
  statusOptions: RecordStatus[];
  onSearchChange: (value: string) => void;
  onStatusChange: (status?: RecordStatus) => void;
}

export function RecordsToolbar({
  status,
  statusOptions,
  onSearchChange,
  onStatusChange,
}: RecordsToolbarProps) {
  return (
    <Space className="management-toolbar" wrap>
      <Input.Search
        allowClear
        placeholder="Tìm kiếm theo tên, mã hoặc thông tin liên quan"
        onSearch={onSearchChange}
        onChange={(event) => {
          if (!event.target.value) {
            onSearchChange("");
          }
        }}
      />
      <Select
        allowClear
        placeholder="Lọc trạng thái"
        value={status}
        onChange={onStatusChange}
        options={statusOptions.map((item) => ({
          value: item,
          label: statusLabel[item],
        }))}
        className="management-toolbar__status"
      />
    </Space>
  );
}

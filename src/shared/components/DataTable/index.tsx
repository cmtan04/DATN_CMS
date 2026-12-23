import { Empty, Table } from "antd";
import type { ColumnsType, TablePaginationConfig } from "antd/es/table";
import type { PaginatedMeta } from "@shared/types";
import "./styles.scss";

export interface DataTableProps<T = Record<string, unknown>> {
  columns: ColumnsType<T>;
  records: T[];
  paginatedMeta?: PaginatedMeta;
  isLoading: boolean;
  rowKey?: string | ((record: T) => string);
  onTableChange?: (pagination: TablePaginationConfig) => void;
  className?: string;
  pageSizeOptions?: number[];
}

export function DataTable<T extends object = Record<string, unknown>>({
  columns,
  records,
  paginatedMeta,
  isLoading,
  rowKey = "id",
  onTableChange,
  className = "",
  pageSizeOptions = [5, 10, 20, 50, 100],
}: DataTableProps<T>) {
  return (
    <Table<T>
      rowKey={rowKey}
      columns={columns}
      dataSource={records}
      loading={isLoading}
      locale={{ emptyText: <Empty description="Không có dữ liệu phù hợp." /> }}
      pagination={
        paginatedMeta
          ? {
              current: paginatedMeta.page,
              pageSize: paginatedMeta.limit,
              total: paginatedMeta.total,
              showSizeChanger: true,
              pageSizeOptions,
              showTotal: (total, range) =>
                `${range[0]}-${range[1]} trên tổng số ${total} bản ghi`,
            }
          : { pageSize: 5, showSizeChanger: true }
      }
      onChange={(pagination) => onTableChange?.(pagination)}
      scroll={{ x: "max-content" }}
      className={`app-data-table ${className}`.trim()}
    />
  );
}

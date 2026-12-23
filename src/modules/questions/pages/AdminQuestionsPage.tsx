import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Card, Space, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import dayjs from "dayjs";
import { DataTable, DataToolbar, PageHeader } from "@shared/components";
import { useKeepPageInRange, useListParams } from "@shared/hooks";
import type { SectionToolbarConfig } from "@shared/types";
import { extractApiError } from "@shared/utils";
import {
  adminQuestionsKey,
  askerName,
  QUESTIONS_MAX_LIMIT,
  QUESTIONS_PAGE_SIZES,
  questionsApi,
  type Question,
} from "../api";

const { Paragraph, Text } = Typography;

const toolbarConfig: SectionToolbarConfig = {
  searchPlaceholder: "Tìm nội dung, địa điểm...",
  filters: [
    {
      key: "isHidden",
      placeholder: "Hiển thị",
      width: 150,
      options: [
        { value: "false", label: "Đang hiện" },
        { value: "true", label: "Đã ẩn" },
      ],
    },
  ],
  sortOptions: [],
  defaultSort: { sortBy: "createdAt", sortOrder: "DESC" },
};

export function AdminQuestionsPage() {
  const { message, modal } = App.useApp();
  const queryClient = useQueryClient();
  const list = useListParams(toolbarConfig, QUESTIONS_MAX_LIMIT);

  const params = {
    page: list.page,
    limit: list.limit,
    search: list.keyword || undefined,
    isHidden: list.filterValues.isHidden,
  };
  const questions = useQuery({
    queryKey: [...adminQuestionsKey, params],
    queryFn: () => questionsApi.listForAdmin(params),
    placeholderData: (previous) => previous,
  });
  useKeepPageInRange(
    list,
    questions.isPlaceholderData ? undefined : questions.data?.meta.totalPages,
  );

  const setHidden = useMutation({
    mutationFn: ({ id, isHidden }: { id: number; isHidden: boolean }) =>
      questionsApi.setHidden(id, isHidden),
    onSuccess: (_, { isHidden }) => {
      message.success(isHidden ? "Đã ẩn câu hỏi." : "Đã hiện lại câu hỏi.");
    },
    onError: (error: unknown) => {
      message.error(extractApiError(error, "Không thể cập nhật câu hỏi."));
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: adminQuestionsKey }),
  });

  const toggle = ({ id, isHidden }: Question) => {
    if (isHidden) {
      setHidden.mutate({ id, isHidden: false });
      return;
    }
    modal.confirm({
      title: "Ẩn câu hỏi này?",
      content: "Câu hỏi và câu trả lời sẽ không còn hiện trên trang địa điểm.",
      okText: "Ẩn câu hỏi",
      okButtonProps: { danger: true },
      cancelText: "Hủy",
      centered: true,
      onOk: () => setHidden.mutate({ id, isHidden: true }),
    });
  };

  const columns: ColumnsType<Question> = [
    { title: "Khách hàng", key: "asker", width: 160, render: (_, row) => askerName(row) },
    {
      title: "Địa điểm",
      dataIndex: "locationName",
      width: 200,
      render: (name: string | null) => name ?? "-",
    },
    {
      title: "Câu hỏi và trả lời",
      key: "content",
      width: 420,
      render: (_, row) => (
        <div style={{ maxWidth: 420, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
          <Paragraph style={{ margin: 0 }}>{row.content}</Paragraph>
          {row.answer ? (
            <Text>
              <Text type="secondary">Trả lời: </Text>
              {row.answer}
            </Text>
          ) : (
            <Text type="secondary">Chưa trả lời</Text>
          )}
        </div>
      ),
    },
    {
      title: "Thời gian",
      dataIndex: "createdAt",
      width: 150,
      render: (value: string) => (
        <span className="tabular-nums">{dayjs(value).format("DD/MM/YYYY HH:mm")}</span>
      ),
    },
    {
      title: "Trạng thái",
      dataIndex: "isHidden",
      width: 110,
      render: (isHidden: boolean) =>
        isHidden ? <Tag>Đã ẩn</Tag> : <Tag color="green">Đang hiện</Tag>,
    },
    {
      title: "Thao tác",
      key: "actions",
      fixed: "right",
      width: 110,
      render: (_, row) => (
        <Button
          size="small"
          danger={!row.isHidden}
          loading={setHidden.isPending && setHidden.variables.id === row.id}
          onClick={() => toggle(row)}
        >
          {row.isHidden ? "Hiện lại" : "Ẩn"}
        </Button>
      ),
    },
  ];

  return (
    <Space orientation="vertical" size={16} style={{ width: "100%" }}>
      <PageHeader
        title="Kiểm duyệt hỏi đáp"
        description="Ẩn câu hỏi hoặc câu trả lời có nội dung không phù hợp."
      />
      <Card>
        <DataToolbar
          config={toolbarConfig}
          keyword={list.keyword}
          filterValues={list.filterValues}
          onSearchChange={list.onSearchChange}
          onFilterChange={list.onFilterChange}
          onSortChange={list.onSortChange}
        />
        {questions.isError ? (
          <Alert
            type="error"
            showIcon
            title={extractApiError(questions.error, "Không tải được câu hỏi.")}
            action={
              <Button size="small" onClick={() => void questions.refetch()}>
                Thử lại
              </Button>
            }
          />
        ) : (
          <DataTable
            columns={columns}
            records={questions.data?.data ?? []}
            paginatedMeta={questions.data?.meta}
            isLoading={questions.isFetching}
            pageSizeOptions={QUESTIONS_PAGE_SIZES}
            onTableChange={list.onTableChange}
          />
        )}
      </Card>
    </Space>
  );
}

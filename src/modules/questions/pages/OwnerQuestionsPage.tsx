import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Alert,
  App,
  Button,
  Card,
  Empty,
  Flex,
  Input,
  Pagination,
  Segmented,
  Select,
  Space,
  Spin,
  Tag,
  Typography,
} from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { locationsApi } from "@modules/owner/locations/api";
import { PageHeader } from "@shared/components";
import { useKeepPageInRange, useListParams } from "@shared/hooks";
import type { SectionToolbarConfig } from "@shared/types";
import { extractApiError } from "@shared/utils";
import {
  askerName,
  ownerQuestionsKey,
  QUESTIONS_MAX_LIMIT,
  QUESTIONS_PAGE_SIZES,
  questionsApi,
  type Question,
} from "../api";

const { Paragraph, Text } = Typography;

const listConfig: SectionToolbarConfig = {
  filters: [
    { key: "answered", placeholder: "Trạng thái", options: [] },
    { key: "locationId", placeholder: "Địa điểm", options: [] },
  ],
  sortOptions: [],
  defaultSort: { sortBy: "createdAt", sortOrder: "DESC" },
};

const answeredOptions = [
  { value: "false", label: "Chờ trả lời" },
  { value: "true", label: "Đã trả lời" },
  { value: "all", label: "Tất cả" },
];

function QuestionCard({ question }: { question: Question }) {
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState(question.answer ?? "");
  const [editing, setEditing] = useState(false);
  const answered = Boolean(question.answeredAt);

  const send = useMutation({
    mutationFn: () => questionsApi.answer(question.id, draft.trim()),
    onSuccess: async () => {
      message.success(answered ? "Đã sửa câu trả lời." : "Đã trả lời câu hỏi.");
      await queryClient.invalidateQueries({ queryKey: ownerQuestionsKey });
      setEditing(false);
    },
    onError: (error: unknown) => {
      message.error(extractApiError(error, "Không gửi được câu trả lời."));
      void queryClient.invalidateQueries({ queryKey: ownerQuestionsKey });
    },
  });

  const composing = !question.isHidden && (!answered || editing);

  return (
    <Card size="small">
      <Flex vertical gap={8}>
        <Space wrap size={[8, 4]}>
          <Text strong>{askerName(question)}</Text>
          <Text type="secondary">{question.locationName ?? "-"}</Text>
          <Text type="secondary" className="tabular-nums">
            {dayjs(question.createdAt).format("DD/MM/YYYY HH:mm")}
          </Text>
          {question.isHidden && <Tag>Đã ẩn</Tag>}
        </Space>
        <Paragraph style={{ margin: 0, whiteSpace: "pre-wrap" }}>
          {question.content}
        </Paragraph>

        {answered && !composing && (
          <Flex
            gap={12}
            align="start"
            justify="space-between"
            style={{ borderLeft: "2px solid var(--cms-border-strong)", paddingLeft: 12 }}
          >
            <Paragraph style={{ margin: 0, whiteSpace: "pre-wrap" }}>
              {question.answer}
            </Paragraph>
            {!question.isHidden && (
              <Button
                size="small"
                onClick={() => {
                  setDraft(question.answer ?? "");
                  setEditing(true);
                }}
              >
                Sửa
              </Button>
            )}
          </Flex>
        )}

        {composing && (
          <Flex vertical gap={8}>
            <Input.TextArea
              aria-label="Câu trả lời"
              placeholder="Câu trả lời hiển thị công khai. Không ghi số điện thoại, email hoặc liên kết."
              autoSize={{ minRows: 2, maxRows: 8 }}
              maxLength={1000}
              showCount
              disabled={send.isPending}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              style={{ marginBottom: 16 }}
            />
            <Space style={{ justifyContent: "flex-end" }}>
              {editing && (
                <Button disabled={send.isPending} onClick={() => setEditing(false)}>
                  Hủy
                </Button>
              )}
              <Button
                type="primary"
                disabled={!draft.trim()}
                loading={send.isPending}
                onClick={() => send.mutate()}
              >
                {editing ? "Lưu" : "Trả lời"}
              </Button>
            </Space>
          </Flex>
        )}
      </Flex>
    </Card>
  );
}

export function OwnerQuestionsPage() {
  const list = useListParams(listConfig, QUESTIONS_MAX_LIMIT);
  const answered = list.filterValues.answered ?? "false";
  const { locationId } = list.filterValues;

  const params = {
    page: list.page,
    limit: list.limit,
    locationId,
    answered: answered === "all" ? undefined : answered,
  };
  const questions = useQuery({
    queryKey: [...ownerQuestionsKey, params],
    queryFn: () => questionsApi.listForOwner(params),
    placeholderData: (previous) => previous,
  });
  useKeepPageInRange(
    list,
    questions.isPlaceholderData ? undefined : questions.data?.meta.totalPages,
  );

  // ponytail: the filter lists the 100 newest locations; page it if an owner has more.
  const locations = useQuery({
    queryKey: ["owner", "questions-locations"],
    queryFn: () =>
      locationsApi.listLocations({
        page: 1,
        limit: 100,
        sortBy: "createdAt",
        sortOrder: "DESC",
      }),
  });

  const rows = questions.data?.data ?? [];
  const meta = questions.data?.meta;

  return (
    <Space orientation="vertical" size={16} style={{ width: "100%" }}>
      <PageHeader
        title="Hỏi đáp"
        description="Trả lời câu hỏi của khách về địa điểm của bạn. Câu trả lời hiển thị công khai."
        extra={
          questions.data && (
            <Tag
              color={questions.data.unansweredCount > 0 ? "gold" : "default"}
              className="tabular-nums"
            >
              {questions.data.unansweredCount} câu chờ trả lời
            </Tag>
          )
        }
      />
      <Flex wrap gap={12}>
        <Segmented
          options={answeredOptions}
          value={answered}
          onChange={(value) => list.onFilterChange("answered", value)}
        />
        <Select
          allowClear
          showSearch={{ optionFilterProp: "label" }}
          placeholder="Tất cả địa điểm"
          aria-label="Địa điểm"
          style={{ width: 260, maxWidth: "100%" }}
          loading={locations.isLoading}
          value={locationId}
          onChange={(value) => list.onFilterChange("locationId", value)}
          options={(locations.data?.data ?? []).map(({ id, name }) => ({
            value: String(id),
            label: name,
          }))}
        />
      </Flex>

      {questions.isError && (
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
      )}
      {/* Stays mounted when a reload fails, so that drafts are kept. */}
      {(questions.data || !questions.isError) && (
        <Spin spinning={questions.isLoading || questions.isPlaceholderData}>
          <Flex vertical gap={12}>
            {rows.map((question) => (
              <QuestionCard key={question.id} question={question} />
            ))}
            {questions.isSuccess && rows.length === 0 && (
              <Card>
                <Empty
                  description={
                    answered === "false"
                      ? "Không có câu hỏi nào chờ trả lời."
                      : "Chưa có câu hỏi phù hợp."
                  }
                />
              </Card>
            )}
          </Flex>
        </Spin>
      )}

      {meta && meta.total > QUESTIONS_PAGE_SIZES[0] && (
        <Pagination
          align="end"
          current={meta.page}
          pageSize={meta.limit}
          total={meta.total}
          showSizeChanger
          pageSizeOptions={QUESTIONS_PAGE_SIZES}
          onChange={(current, pageSize) => list.onTableChange({ current, pageSize })}
        />
      )}
    </Space>
  );
}

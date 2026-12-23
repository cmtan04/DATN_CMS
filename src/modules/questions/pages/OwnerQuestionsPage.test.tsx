import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App } from "antd";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { questionsApi, type Question } from "../api";
import { OwnerQuestionsPage } from "./OwnerQuestionsPage";

vi.mock("@modules/owner/locations/api", () => ({
  locationsApi: { listLocations: vi.fn().mockResolvedValue({ data: [] }) },
}));

const question = (over: Partial<Question> = {}): Question => ({
  id: 1,
  locationId: 10,
  locationName: "Nhà A",
  content: "Có bếp không?",
  answer: null,
  answeredAt: null,
  createdAt: "2026-12-20T03:00:00.000Z",
  isHidden: false,
  asker: { fullName: "Lê Khách", avatarUrl: null },
  ...over,
});

const open = (rows: Question[], url = "/owner/questions") => {
  const list = vi.spyOn(questionsApi, "listForOwner").mockResolvedValue({
    data: rows,
    meta: { page: 1, limit: 10, total: rows.length, totalPages: 1 },
    unansweredCount: 3,
  });
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <App>
        <MemoryRouter initialEntries={[url]}>
          <OwnerQuestionsPage />
        </MemoryRouter>
      </App>
    </QueryClientProvider>,
  );
  return list;
};

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("OwnerQuestionsPage", () => {
  it("starts with the questions waiting for an answer and counts them all", async () => {
    const list = open([question()]);
    expect(await screen.findByText("Có bếp không?")).toBeInTheDocument();
    expect(screen.getByText("3 câu chờ trả lời")).toBeInTheDocument();
    expect(list).toHaveBeenCalledWith(
      expect.objectContaining({ answered: "false", page: 1, limit: 10 }),
    );
  });

  it("asks the API for every question, and never for more than it allows", async () => {
    const list = open([question()], "/owner/questions?answered=all&limit=100");
    await screen.findByText("Có bếp không?");
    expect(list).toHaveBeenCalledWith(
      expect.objectContaining({ answered: undefined, limit: 50 }),
    );
  });

  it("sends the trimmed answer, and refuses an empty one", async () => {
    const answer = vi.spyOn(questionsApi, "answer").mockResolvedValue(question());
    open([question()]);
    const box = await screen.findByLabelText("Câu trả lời");
    fireEvent.change(box, { target: { value: "   " } });
    expect(screen.getByRole("button", { name: "Trả lời" })).toBeDisabled();

    fireEvent.change(box, { target: { value: "  Có bếp ạ " } });
    fireEvent.click(screen.getByRole("button", { name: "Trả lời" }));
    await waitFor(() => expect(answer).toHaveBeenCalledWith(1, "Có bếp ạ"));
  });

  it("keeps the draft and shows the reason when the answer is refused", async () => {
    vi.spyOn(questionsApi, "answer").mockRejectedValue({
      response: { data: { message: "Không được chứa số điện thoại" } },
    });
    open([question()]);
    const box = await screen.findByLabelText("Câu trả lời");
    fireEvent.change(box, { target: { value: "Gọi 0912345678" } });
    fireEvent.click(screen.getByRole("button", { name: "Trả lời" }));

    expect(await screen.findByText("Không được chứa số điện thoại")).toBeInTheDocument();
    expect(screen.getByLabelText("Câu trả lời")).toHaveValue("Gọi 0912345678");
  });

  it("keeps the draft when the list cannot be loaded again", async () => {
    vi.spyOn(questionsApi, "answer").mockRejectedValue(new Error("offline"));
    const list = open([question()]);
    const box = await screen.findByLabelText("Câu trả lời");
    list.mockRejectedValue(new Error("offline"));
    fireEvent.change(box, { target: { value: "Có bếp từ" } });
    fireEvent.click(screen.getByRole("button", { name: "Trả lời" }));

    expect(await screen.findByText("Không tải được câu hỏi.")).toBeInTheDocument();
    expect(screen.getByLabelText("Câu trả lời")).toHaveValue("Có bếp từ");
  });

  it("edits an answer already given", async () => {
    const answer = vi.spyOn(questionsApi, "answer").mockResolvedValue(question());
    open([question({ answer: "Có", answeredAt: "2026-12-20T04:00:00.000Z" })]);
    expect(await screen.findByText("Có")).toBeInTheDocument();
    expect(screen.queryByLabelText("Câu trả lời")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Sửa" }));
    const box = screen.getByLabelText("Câu trả lời");
    expect(box).toHaveValue("Có");
    fireEvent.change(box, { target: { value: "Có, bếp từ" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu" }));
    await waitFor(() => expect(answer).toHaveBeenCalledWith(1, "Có, bếp từ"));
  });

  it("only shows a question hidden by an admin", async () => {
    open([question({ isHidden: true })]);
    expect(await screen.findByText("Đã ẩn")).toBeInTheDocument();
    expect(screen.queryByLabelText("Câu trả lời")).toBeNull();
    expect(screen.queryByRole("button", { name: "Sửa" })).toBeNull();
  });
});

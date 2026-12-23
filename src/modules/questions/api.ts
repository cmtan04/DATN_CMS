import { axiosClient } from "@shared/services";
import type { PaginatedResponse } from "@shared/types";

/** The API refuses more questions per page. */
export const QUESTIONS_MAX_LIMIT = 50;
export const QUESTIONS_PAGE_SIZES = [10, 20, QUESTIONS_MAX_LIMIT];

export interface Question {
  id: number;
  locationId: number;
  locationName: string | null;
  content: string;
  answer: string | null;
  answeredAt: string | null;
  createdAt: string;
  isHidden: boolean;
  asker: { fullName: string | null; avatarUrl: string | null };
}

export interface OwnerQuestions extends PaginatedResponse<Question> {
  /** Questions waiting for an answer in all locations of the owner. */
  unansweredCount: number;
}

interface Paging {
  page: number;
  limit: number;
}

export const ownerQuestionsKey = ["owner", "questions"] as const;
export const adminQuestionsKey = ["admin", "questions"] as const;

export const askerName = ({ asker }: Question) => asker.fullName || "Khách hàng";

export const questionsApi = {
  async listForOwner(
    params: Paging & { locationId?: string; answered?: string },
  ) {
    const { data } = await axiosClient.get<OwnerQuestions>("/owner/questions", {
      params,
    });
    return data;
  },
  async answer(id: number, answer: string) {
    const { data } = await axiosClient.patch<Question>(
      `/owner/questions/${id}/answer`,
      { answer },
    );
    return data;
  },
  async listForAdmin(params: Paging & { search?: string; isHidden?: string }) {
    const { data } = await axiosClient.get<PaginatedResponse<Question>>(
      "/admin/location-questions",
      { params },
    );
    return data;
  },
  async setHidden(id: number, isHidden: boolean) {
    const { data } = await axiosClient.patch<Question>(
      `/admin/location-questions/${id}/visibility`,
      { isHidden },
    );
    return data;
  },
};

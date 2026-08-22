import axios from "axios";

export const getAuthErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    const responseData = error.response?.data;

    if (responseData && typeof responseData === "object") {
      if ("message" in responseData) {
        if (Array.isArray(responseData.message)) {
          return responseData.message.join(", ");
        }
        if (typeof responseData.message === "string") {
          return responseData.message;
        }
      }
      if ("error" in responseData && typeof responseData.error === "string") {
        return responseData.error;
      }
    }

    if (error.response?.status === 401) {
      return "Email hoặc mật khẩu không chính xác.";
    }

    if (error.response?.status === 403) {
      return "Tài khoản không có quyền truy cập khu vực này.";
    }

    if (error.code === "ECONNABORTED" || error.message?.includes("timeout")) {
      return "Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối mạng.";
    }

    if (error.response?.status === 500) {
      return "Lỗi máy chủ nội bộ. Vui lòng thử lại sau.";
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return "Không thể hoàn tất yêu cầu. Vui lòng thử lại.";
};


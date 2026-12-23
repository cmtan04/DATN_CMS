import type { Page, Request } from "@playwright/test";

export type Handler = (request: Request, url: URL) => unknown;

export const admin = {
  id: 1,
  email: "admin@example.test",
  userRole: 0,
  profile: { fullName: "Quản trị A" },
};
export const owner = {
  id: 2,
  email: "owner@example.test",
  userRole: 1,
  ownerRequestStatus: 2,
  profile: { fullName: "Chủ B" },
};

export const pageOf = (rows: unknown[], extra: object = {}) => ({
  data: rows,
  meta: { page: 1, limit: 10, total: rows.length, totalPages: rows.length ? 1 : 0 },
  ...extra,
});
export const refuse = (status: number, message: string) => ({ __status: status, message });

/** Signs in as `user` and answers API calls by "METHOD /path". */
export async function open(
  page: Page,
  user: typeof admin | typeof owner,
  path: string,
  routes: Record<string, Handler>,
) {
  await page.addInitScript(() => {
    localStorage.setItem("accessToken", "e2e-access");
    localStorage.setItem("refreshToken", "e2e-refresh");
  });
  await page.route("**/*", async (route) => {
    const request = route.request();
    if (!["xhr", "fetch", "eventsource"].includes(request.resourceType())) {
      return route.continue();
    }
    const url = new URL(request.url());
    if (url.pathname.includes("/notifications/stream")) {
      return route.fulfill({ contentType: "text/event-stream", body: ": ok\n\n" });
    }
    const handler = routes[`${request.method()} ${url.pathname}`];
    const body = handler
      ? await handler(request, url)
      : url.pathname === "/users/me"
        ? user
        : url.pathname === "/notifications/me"
          ? { items: [], unreadCount: 0 }
          : /\/(transfers|banks)$/.test(url.pathname)
            ? []
            : pageOf([]);
    const status = (body as { __status?: number } | undefined)?.__status ?? 200;
    // NestJS sends null as an empty body.
    if (body === null) return route.fulfill({ status, body: "" });
    return route.fulfill({ status, json: body ?? {} });
  });
  await page.goto(path);
}

/** Exact label; antd puts the name of an icon in front of it. */
export const press = (page: Page, name: string) =>
  page.getByRole("button", { name: new RegExp(`(^|^[a-z-]+ )${name}$`) }).click();

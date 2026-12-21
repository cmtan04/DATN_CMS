import { fork, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

test.skip(
  process.env.LIVE_E2E !== "1",
  "Requires built be-datn and local MySQL 3306",
);
test.use({ trace: "off", video: "off", screenshot: "off" });
test.setTimeout(90_000);

interface ReadyMsg {
  type: "ready";
  owner: { id: number; email: string };
  customer: { id: number; email: string };
  password: string;
  locationId: number;
}
type Msg = ReadyMsg | { type: "cleaned" } | { type: "failed"; phase: string; code?: string };

const baseUrl = process.env.VITE_API_BASE_URL || "http://127.0.0.1:8089";
const beRoot = resolve(process.env.UC06_BE_WORKTREE || resolve(process.cwd(), "../be-datn"));

function waitMsg<T extends Msg["type"]>(child: ChildProcess, type: T, timeout = 60_000) {
  return new Promise<Extract<Msg, { type: T }>>((res, rej) => {
    const timer = setTimeout(() => done(new Error("IPC timeout: " + type)), timeout);
    const onMsg = (m: Msg) => {
      if (m.type === "failed") done(new Error(m.phase + " " + (m.code || "")));
      else if (m.type === type) done(undefined, m as Extract<Msg, { type: T }>);
    };
    const onExit = (code: number | null) => done(new Error("Fixture exited: " + code));
    const done = (err?: Error, val?: Extract<Msg, { type: T }>) => {
      clearTimeout(timer);
      child.off("message", onMsg);
      child.off("exit", onExit);
      if (err) rej(err);
      else if (val) res(val);
    };
    child.on("message", onMsg);
    child.once("exit", onExit);
  });
}

let child: ChildProcess;
let fixture: ReadyMsg;

test.beforeAll(async () => {
  child = fork(
    fileURLToPath(new URL("./helpers/uc06-live-backend.cjs", import.meta.url)),
    [],
    {
      cwd: beRoot,
      env: { ...process.env, VITE_API_BASE_URL: baseUrl },
      stdio: ["ignore", "pipe", "pipe", "ipc"],
    },
  );
  fixture = await waitMsg(child, "ready");
});

test.afterAll(async () => {
  if (!child) return;
  const cleaned = waitMsg(child, "cleaned", 20_000);
  const exited = once(child, "exit");
  child.send("stop");
  await cleaned;
  await exited;
});

test("displays review breakdown, replies with repliedAt, and submits owner violation report against real BE+MySQL", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByPlaceholder("admin@stayhub.vn hoặc tài khoản chủ cơ sở").fill(fixture.owner.email);
  await page.getByPlaceholder("Nhập mật khẩu").fill(fixture.password);
  await page.getByRole("button", { name: "Đăng nhập hệ thống" }).click();
  await expect(page).toHaveURL(/\/owner\/dashboard$/);

  await page.goto("/owner/reviews");
  await expect(page.getByText("Phòng rất sạch đẹp")).toBeVisible();
  await expect(page.getByText("5★: 1")).toBeVisible();

  await page.getByRole("button", { name: /Phản hồi/i }).click();
  await page.getByPlaceholder(/Cảm ơn bạn đã ghé thăm/i).fill("Cảm ơn quý khách nhiều!");
  await page.getByRole("button", { name: /Gửi phản hồi/i }).click();
  await expect(page.locator("#root").getByText("Cảm ơn quý khách nhiều!")).toBeVisible();

  await page.getByRole("button", { name: /Báo cáo/i }).click();
  await page.getByPlaceholder(/Mô tả nội dung vi phạm/i).fill("Nghi vấn spam");
  await page.getByRole("button", { name: /Gửi báo cáo/i }).click();
  await expect(page.getByText(/Đã gửi báo cáo vi phạm/i)).toBeVisible();
});

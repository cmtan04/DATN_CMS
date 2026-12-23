import { fork, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, type Page } from "@playwright/test";

export const apiUrl = process.env.VITE_API_BASE_URL || "http://127.0.0.1:8089";
const helper = (name: string) => fileURLToPath(new URL(name, import.meta.url));

type Row = Record<string, unknown>;
type Message =
  | { type: "ready" }
  | { type: "rows"; rows: Row[] }
  | { type: "cleaned" }
  | { type: "failed"; phase: string; code?: string };

/** The built backend on a temporary schema that is dropped by `stop`. */
export class LiveBackend<Ready extends { type: "ready" }> {
  private child?: ChildProcess;

  async start(extension?: string): Promise<Ready> {
    this.child = fork(
      helper("./cms-api-integration-live-backend.cjs"),
      extension ? [helper(extension)] : [],
      {
        cwd: resolve(process.env.BE_WORKTREE || "../be-datn"),
        env: { ...process.env, VITE_API_BASE_URL: apiUrl },
        stdio: ["ignore", "ignore", "inherit", "ipc"],
      },
    );
    return (await this.receive("ready", 60_000)) as Ready;
  }

  async stop() {
    const { child } = this;
    if (!child || child.exitCode !== null) return;
    const exited = once(child, "exit");
    const cleaned = this.receive("cleaned", 20_000);
    child.send("stop");
    await cleaned;
    await exited;
  }

  /** Acts for someone outside the CMS, or reads what was saved. */
  sql = async (statement: string, values: unknown[]) => {
    const answer = this.receive("rows", 10_000);
    this.child?.send({ sql: statement, values });
    return (await answer).rows;
  };

  /** Changes how the extension's stand-ins behave. */
  fake = async (change: object) => {
    const answer = this.receive("rows", 10_000);
    this.child?.send({ fake: change });
    await answer;
  };

  private receive<T extends Message["type"]>(type: T, timeout: number) {
    const child = this.child!;
    return new Promise<Extract<Message, { type: T }>>((done, fail) => {
      const finish = () => {
        clearTimeout(timer);
        child.off("message", onMessage);
        child.off("exit", onExit);
      };
      const onMessage = (message: Message) => {
        if (message.type !== type && message.type !== "failed") return;
        finish();
        if (message.type === "failed") {
          fail(new Error(`${message.phase} ${message.code ?? ""}`));
        } else done(message as Extract<Message, { type: T }>);
      };
      const onExit = (code: number | null) => {
        finish();
        fail(new Error(`Backend exited: ${code}`));
      };
      const timer = setTimeout(() => {
        finish();
        fail(new Error(`No "${type}" from the backend`));
      }, timeout);
      child.on("message", onMessage);
      child.once("exit", onExit);
    });
  }
}

export async function signInAs(page: Page, email: string, password: string, home: string) {
  await page.goto("/login");
  await page.getByPlaceholder("admin@stayhub.vn hoặc tài khoản chủ cơ sở").fill(email);
  await page.getByPlaceholder("Nhập mật khẩu").fill(password);
  await page.getByRole("button", { name: "Đăng nhập hệ thống" }).click();
  await expect(page).toHaveURL(new RegExp(`${home}/dashboard$`));
}

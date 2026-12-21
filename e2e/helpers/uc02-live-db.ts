import { fork, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

type Account = { id: number; email: string };
interface Ready {
  type: "ready";
  admin: Account;
  applicants: Account[];
  password: string;
  otp: string;
}
type Message = Ready | { type: "streams-disconnected"; disconnected: number }
  | { type: "cleaned" }
  | { type: "failed"; phase: string; code?: string; schema?: string };

function receive<T extends Message["type"]>(child: ChildProcess, type: T, timeout = 15_000) {
  return new Promise<Extract<Message, { type: T }>>((resolveMessage, reject) => {
    const timer = setTimeout(() => finish(new Error("Backend fixture timeout: " + type)), timeout);
    const onMessage = (message: Message) => {
      if (message.type === "failed") {
        finish(new Error([message.phase, message.code, message.schema].filter(Boolean).join(" ")));
      } else if (message.type === type) {
        finish(undefined, message as Extract<Message, { type: T }>);
      }
    };
    const onExit = (code: number | null) => finish(new Error("Backend fixture exited: " + code));
    const finish = (error?: Error, message?: Extract<Message, { type: T }>) => {
      clearTimeout(timer);
      child.off("message", onMessage);
      child.off("exit", onExit);
      child.off("error", finish);
      if (error) reject(error);
      else if (message) resolveMessage(message);
    };
    child.on("message", onMessage);
    child.once("exit", onExit);
    child.once("error", finish);
  });
}

export async function startUc02Backend() {
  const root = process.env.UC02_BE_WORKTREE;
  if (!root) throw new Error("Set UC02_BE_WORKTREE to a built UC-02 backend worktree");
  const child = fork(fileURLToPath(new URL("./uc02-live-backend.cjs", import.meta.url)), [], {
    cwd: resolve(root), stdio: ["ignore", "ignore", "ignore", "ipc"],
  });
  let ready: Ready;
  try {
    ready = await receive(child, "ready", 45_000);
  } catch (error) {
    if (child.connected) child.disconnect();
    throw error;
  }

  return {
    ...ready,
    async disconnectStreams() {
      const response = receive(child, "streams-disconnected");
      child.send("disconnect-streams");
      return (await response).disconnected;
    },
    async close() {
      const cleaned = receive(child, "cleaned");
      const exited = once(child, "exit");
      child.send("stop");
      try {
        await cleaned;
        const [code] = await exited;
        if (code !== 0) throw new Error("Backend fixture cleanup exit code: " + code);
      } catch (error) {
        if (child.connected) child.disconnect();
        throw error;
      }
    },
  };
}

const { randomUUID } = require("node:crypto");
const { createRequire } = require("node:module");
const { resolve } = require("node:path");

const backendRequire = createRequire(resolve(process.cwd(), "package.json"));
const tag = randomUUID().replaceAll("-", "");
const schema = "uc02_cms_e2e_" + tag;
const password = "E2e-" + randomUUID();
const otp = "654321";
const streams = new Set();

let connection;
let migrations;
let app;
let created = false;
let cleaning;
let phase = "configuration";

function tell(message, onSent) {
  if (process.connected) process.send(message, onSent);
  else onSent?.();
}

function cleanup() {
  if (cleaning) return cleaning;
  cleaning = (async () => {
    try {
      if (app) {
        for (const response of streams) response.destroy();
        app.getHttpServer().closeAllConnections();
        await app.close();
      }
      if (migrations?.isInitialized) await migrations.destroy();
    } finally {
      try {
        if (created) {
          await connection.query("DROP DATABASE " + schema);
          const [remaining] = await connection.execute(
            "SELECT SCHEMA_NAME FROM information_schema.SCHEMATA WHERE SCHEMA_NAME = ?",
            [schema],
          );
          if (remaining.length) throw new Error("Schema is still present");
        }
      } finally {
        await connection?.end();
      }
    }
  })();
  return cleaning;
}

function stop() {
  void cleanup().then(
    () => tell({ type: "cleaned" }, () => process.exit(0)),
    () => tell({ type: "failed", phase: "cleanup", schema }, () => process.exit(1)),
  );
}

async function start() {
  const url = new URL(process.env.VITE_API_BASE_URL || "");
  const username = process.env.UC02_MYSQL_USER;
  const dbPassword = process.env.UC02_MYSQL_PASSWORD;
  if (url.protocol !== "http:" || url.hostname !== "127.0.0.1" || !url.port ||
      url.origin !== process.env.VITE_API_BASE_URL || !username || dbPassword === undefined ||
      !/^uc02_cms_e2e_[a-f0-9]{32}$/.test(schema)) {
    throw new Error("Configure a loopback backend URL and local MySQL credentials");
  }

  Object.assign(process.env, {
    DB_HOST: "127.0.0.1", DB_PORT: "3306", DB_USERNAME: username, DB_PASSWORD: dbPassword,
    DB_DATABASE: schema, DB_CA: "", DB_SSL: "false", TYPEORM_SYNC: "false",
    JWT_ACCESS_SECRET: randomUUID(), JWT_REFRESH_SECRET: randomUUID(),
    PAYOS_CLIENT_ID: "local-e2e", PAYOS_API_KEY: "local-e2e", PAYOS_CHECKSUM_KEY: "local-e2e",
    UC02_FCM_ENABLED: "false",
  });

  phase = "initialize disposable MySQL schema";
  const { createConnection } = backendRequire("mysql2/promise");
  connection = await createConnection({
    host: "127.0.0.1", port: 3306, user: username, password: dbPassword, connectTimeout: 3000,
  });
  await connection.query("CREATE DATABASE " + schema);
  created = true;
  await connection.changeUser({ database: schema });

  phase = "apply application migrations";
  const { DataSource } = backendRequire("typeorm");
  const { cliDataSourceOptions } = backendRequire("./dist/data-source");
  migrations = await new DataSource({
    ...cliDataSourceOptions, migrations: ["dist/migrations/*.js"],
  }).initialize();
  const applied = await migrations.runMigrations();
  if (!applied.some(({ name }) => name === "Uc02NotificationDelivery1797465600000")) {
    throw new Error("UC-02 migration missing");
  }

  phase = "create fixture accounts";
  const hash = await backendRequire("bcrypt").hash(password, 10);
  async function seed(label, role) {
    const email = "e2e-uc02-cms-" + label + "-" + tag + "@example.test";
    const [profile] = await connection.execute(
      "INSERT INTO tb_user_profile (fullName, phoneNumber) VALUES (?, ?)",
      ["E2E CMS " + label, "0912345678"],
    );
    const [user] = await connection.execute(
      "INSERT INTO tb_user_default (email, password, userRole, status, isEmailVerified, userProfileId) VALUES (?, ?, ?, 0, 1, ?)",
      [email, hash, role, profile.insertId],
    );
    if (role === 2) {
      await connection.execute(
        "INSERT INTO otp (email, otp, purpose, expiresAt) VALUES (?, ?, 'OWN', DATE_ADD(NOW(), INTERVAL 5 MINUTE))",
        [email, otp],
      );
    }
    return { id: user.insertId, email };
  }

  const admin = await seed("admin", 0);
  const applicants = await Promise.all(["first", "second", "third"].map((label) => seed(label, 2)));
  await migrations.destroy();

  phase = "start real NestJS server";
  const { initializeTransactionalContext } = backendRequire("typeorm-transactional");
  const { NestFactory } = backendRequire("@nestjs/core");
  const { ValidationPipe } = backendRequire("@nestjs/common");
  const { AppModule } = backendRequire("./dist/app.module");
  initializeTransactionalContext();
  app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
  app.enableCors({ origin: "*", credentials: true });
  app.use((request, response, next) => {
    if (/^\/notifications\/stream\/\d+$/.test(request.path)) {
      streams.add(response);
      response.once("close", () => streams.delete(response));
    }
    next();
  });
  await app.listen(Number(url.port), "127.0.0.1");
  if (!process.connected) {
    stop();
    return;
  }
  tell({ type: "ready", admin, applicants, password, otp });
}

process.once("disconnect", stop);
process.on("message", (message) => {
  if (message === "disconnect-streams") {
    const disconnected = streams.size;
    for (const response of streams) response.destroy();
    tell({ type: "streams-disconnected", disconnected });
  }
  if (message === "stop") stop();
});

void start().catch(async (error) => {
  try {
    await cleanup();
    tell({ type: "failed", phase, code: error.code }, () => process.exit(1));
  } catch {
    tell({ type: "failed", phase: "cleanup after " + phase, schema }, () => process.exit(1));
  }
});

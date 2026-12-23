const { randomUUID } = require("node:crypto");
const { createRequire } = require("node:module");
const { resolve } = require("node:path");

const backendRequire = createRequire(resolve(process.cwd(), "package.json"));
const tag = randomUUID().replaceAll("-", "");
const schema = "uc05_cms_e2e_" + tag;
const password = "E2e-" + randomUUID();
const bookingCode = "BK-UC05-" + tag.slice(0, 6).toUpperCase();
const laterBookingCode = bookingCode + "L";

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
        app.getHttpServer().closeAllConnections();
        await app.close();
      }
      if (migrations?.isInitialized) await migrations.destroy();
    } finally {
      try {
        if (created) {
          await connection.query("DROP DATABASE " + schema);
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
  backendRequire("dotenv").config({ quiet: true });
  const url = new URL(process.env.VITE_API_BASE_URL || "http://127.0.0.1:8089");
  const username = process.env.UC05_MYSQL_USER || process.env.DB_USERNAME || "root";
  const dbPassword = process.env.UC05_MYSQL_PASSWORD ?? process.env.DB_PASSWORD ?? "";
  if (url.protocol !== "http:" || url.hostname !== "127.0.0.1" || !url.port) {
    throw new Error("Configure a loopback backend URL");
  }

  Object.assign(process.env, {
    DB_HOST: "127.0.0.1",
    DB_PORT: "3306",
    DB_USERNAME: username,
    DB_PASSWORD: dbPassword,
    DB_DATABASE: schema,
    DB_CA: "",
    DB_SSL: "false",
    TYPEORM_SYNC: "false",
    JWT_ACCESS_SECRET: randomUUID(),
    JWT_REFRESH_SECRET: randomUUID(),
    QR_TICKET_SECRET: randomUUID(),
    PAYOS_CLIENT_ID: "local-e2e",
    PAYOS_API_KEY: "local-e2e",
    PAYOS_CHECKSUM_KEY: "local-e2e",
    UC02_FCM_ENABLED: "false",
  });

  phase = "initialize disposable MySQL schema";
  const { createConnection } = backendRequire("mysql2/promise");
  connection = await createConnection({
    host: "127.0.0.1",
    port: 3306,
    user: username,
    password: dbPassword,
    connectTimeout: 5000,
  });
  await connection.query("CREATE DATABASE " + schema);
  created = true;
  await connection.changeUser({ database: schema });

  phase = "apply application migrations";
  const { DataSource } = backendRequire("typeorm");
  const { cliDataSourceOptions } = backendRequire("./dist/data-source");
  migrations = await new DataSource({
    ...cliDataSourceOptions,
    migrations: ["dist/migrations/*.js"],
  }).initialize();
  const applied = await migrations.runMigrations();
  if (!applied.some(({ name }) => name === "Uc05QrTicketAndCheckin1797724800000")) {
    throw new Error("UC-05 migration missing");
  }

  phase = "seed fixtures";
  const hash = await backendRequire("bcrypt").hash(password, 10);
  async function seedUser(label, role) {
    const email = "e2e-uc05-cms-" + label + "-" + tag + "@example.test";
    const [p] = await connection.execute(
      "INSERT INTO tb_user_profile (fullName, phoneNumber) VALUES (?, ?)",
      ["E2E " + label, "0912345678"],
    );
    const [u] = await connection.execute(
      "INSERT INTO tb_user_default (email, password, userRole, status, isEmailVerified, userProfileId) VALUES (?, ?, ?, 0, 1, ?)",
      [email, hash, role, p.insertId],
    );
    return { id: u.insertId, email };
  }

  const owner = await seedUser("owner", 1);
  const customer = await seedUser("customer", 2);
  const [lt] = await connection.execute(
    "INSERT INTO tb_location_type (name, typeUnit, code) VALUES ('Villa', 'phòng', 'VILLA')",
  );
  const [addr] = await connection.execute(
    "INSERT INTO tb_location_address (fullAddress, normalFullAddress, province, district, country, lat, lng) VALUES ('10 Test St', '10 test st', 'Hà Nội', 'Tây Hồ', 'Việt Nam', 21.05, 105.82)",
  );
  const [loc] = await connection.execute(
    "INSERT INTO tb_location (name, description, price, priceUnit, hourlyPrice, nightlyPrice, minHours, bufferMinutes, area, maxGuestCount, quantity, isActive, isLocked, ownerId, locationTypeId, locationAddressId) VALUES ('UC05 Villa', 'Test', 1000000, 'đêm', 200000, 1000000, 2, 30, 60, 4, 2, 1, 0, ?, ?, ?)",
    [owner.id, lt.insertId, addr.insertId],
  );
  const seedBooking = async (code, startDate, endDate) => {
    const [row] = await connection.execute(
      "INSERT INTO tb_booking (userId, locationId, bookingCode, bookingType, startDate, endDate, roomNumber, status, totalAmount, quotedDepositAmount, currency) VALUES (?, ?, ?, 'NIGHTLY', ?, ?, 1, 2, 2000000, 300000, 'vnd')",
      [customer.id, loc.insertId, code, startDate, endDate],
    );
    return row.insertId;
  };
  // Check-in opens on the arrival day, in Vietnam time.
  const vnDay = (days) =>
    new Date(Date.now() + days * 86_400_000 + 7 * 3_600_000).toISOString().slice(0, 10);
  const bookingId = await seedBooking(bookingCode, vnDay(0), vnDay(2));
  await seedBooking(laterBookingCode, "2030-05-01", "2030-05-03");

  phase = "boot nest backend";
  const { initializeTransactionalContext } = backendRequire("typeorm-transactional");
  initializeTransactionalContext();
  const { NestFactory } = backendRequire("@nestjs/core");
  const { ValidationPipe } = backendRequire("@nestjs/common");
  const { AppModule } = backendRequire("./dist/app.module");
  app = await NestFactory.create(AppModule, { logger: false });
  app.enableCors({ origin: true, credentials: true });
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
  await app.listen(Number(url.port), "127.0.0.1");

  tell({
    type: "ready",
    owner,
    customer,
    password,
    bookingCode,
    bookingId,
    laterBookingCode,
  });
}

process.on("message", async (msg) => {
  if (msg === "stop") {
    stop();
  } else if (msg && typeof msg === "object" && msg.type === "get-status") {
    try {
      const [rows] = await connection.execute(
        "SELECT status, checkedInAt, checkedOutAt FROM tb_booking WHERE id = ?",
        [msg.bookingId],
      );
      tell({ type: "status", row: rows[0] || null });
    } catch {
      tell({ type: "failed", phase: "query-status", schema });
    }
  }
});

start().catch((err) => {
  console.error(err);
  tell({ type: "failed", phase, code: err?.code, schema }, () => {
    void cleanup().finally(() => process.exit(1));
  });
});

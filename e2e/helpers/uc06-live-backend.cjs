const { randomUUID } = require("node:crypto");
const { createRequire } = require("node:module");
const { resolve } = require("node:path");

const backendRequire = createRequire(resolve(process.cwd(), "package.json"));
const tag = randomUUID().replaceAll("-", "");
const schema = "uc06_cms_e2e_" + tag;
const password = "E2e-" + randomUUID();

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
        if (created) await connection.query("DROP DATABASE " + schema);
      } finally {
        await connection?.end();
      }
    }
  })();
  return cleaning;
}

async function start() {
  backendRequire("dotenv").config({ quiet: true });
  const url = new URL(process.env.VITE_API_BASE_URL || "http://127.0.0.1:8089");
  const username = process.env.UC06_MYSQL_USER || process.env.DB_USERNAME || "root";
  const dbPassword = process.env.UC06_MYSQL_PASSWORD ?? process.env.DB_PASSWORD ?? "";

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

  phase = "create schema";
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

  phase = "run migrations";
  const { DataSource } = backendRequire("typeorm");
  const { cliDataSourceOptions } = backendRequire("./dist/data-source");
  migrations = await new DataSource({
    ...cliDataSourceOptions,
    migrations: ["dist/migrations/*.js"],
  }).initialize();
  await migrations.runMigrations();

  phase = "seed";
  const hash = await backendRequire("bcrypt").hash(password, 10);
  async function seedUser(label, role) {
    const email = "e2e-uc06-cms-" + label + "-" + tag + "@example.test";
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

  await seedUser("admin", 0);
  const owner = await seedUser("owner", 1);
  const customer = await seedUser("customer", 2);
  const [lt] = await connection.execute(
    "INSERT INTO tb_location_type (name, typeUnit, code) VALUES ('Villa', 'phòng', 'VILLA')",
  );
  const [addr] = await connection.execute(
    "INSERT INTO tb_location_address (fullAddress, normalFullAddress, province, district, country, lat, lng) VALUES ('10 Test St', '10 test st', 'Hà Nội', 'Tây Hồ', 'Việt Nam', 21.05, 105.82)",
  );
  const [loc] = await connection.execute(
    "INSERT INTO tb_location (name, description, price, priceUnit, hourlyPrice, nightlyPrice, minHours, bufferMinutes, area, maxGuestCount, quantity, isActive, isLocked, ownerId, locationTypeId, locationAddressId) VALUES ('UC06 CMS Villa', 'Test', 1000000, 'đêm', 200000, 1000000, 2, 30, 60, 4, 2, 1, 0, ?, ?, ?)",
    [owner.id, lt.insertId, addr.insertId],
  );
  const [bk] = await connection.execute(
    "INSERT INTO tb_booking (userId, locationId, bookingCode, bookingType, startDate, endDate, roomNumber, status, totalAmount, quotedDepositAmount, currency) VALUES (?, ?, ?, 'NIGHTLY', '2030-05-01', '2030-05-03', 1, 4, 2000000, 300000, 'vnd')",
    [customer.id, loc.insertId, "BK-UC06-" + tag.slice(0, 6).toUpperCase()],
  );
  await connection.execute(
    "INSERT INTO tb_location_review (userId, locationId, bookingId, rating, comment, isHidden) VALUES (?, ?, ?, 5, 'Phòng rất sạch đẹp', 0)",
    [customer.id, loc.insertId, bk.insertId],
  );

  phase = "boot nest";
  const { initializeTransactionalContext } = backendRequire("typeorm-transactional");
  initializeTransactionalContext();
  const { NestFactory } = backendRequire("@nestjs/core");
  const { ValidationPipe } = backendRequire("@nestjs/common");
  const { AppModule } = backendRequire("./dist/app.module");
  app = await NestFactory.create(AppModule, { logger: false });
  app.enableCors({ origin: true, credentials: true });
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
  await app.listen(Number(url.port), "127.0.0.1");

  tell({ type: "ready", owner, customer, password, locationId: loc.insertId });
}

process.on("message", (msg) => {
  if (msg === "stop") {
    void cleanup().then(
      () => tell({ type: "cleaned" }, () => process.exit(0)),
      () => tell({ type: "failed", phase: "cleanup" }, () => process.exit(1)),
    );
  }
});

start().catch((err) => {
  console.error(err);
  tell({ type: "failed", phase, code: err?.code }, () => {
    void cleanup().finally(() => process.exit(1));
  });
});

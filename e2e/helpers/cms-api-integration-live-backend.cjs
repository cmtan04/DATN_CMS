const { randomUUID } = require("node:crypto");
const { createRequire } = require("node:module");
const { resolve } = require("node:path");

const backendRequire = createRequire(resolve(process.cwd(), "package.json"));
const tag = randomUUID().replaceAll("-", "");
const schema = "cms_api_e2e_" + tag;
const password = "E2e-" + randomUUID();
// Another suite may add its own rows and stand-ins: { seed, boot, onMessage }.
const extension = process.argv[2] ? require(process.argv[2]) : undefined;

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
  const username = process.env.DB_USERNAME || "root";
  const dbPassword = process.env.DB_PASSWORD ?? "";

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
    PAYOS_PAYOUT_CLIENT_ID: "",
    PAYOS_PAYOUT_API_KEY: "",
    PAYOS_PAYOUT_CHECKSUM_KEY: "",
    UC02_FCM_ENABLED: "false",
    // Good for signing only: nothing can reach a real account.
    CLOUDINARY_CLOUD_NAME: "local-e2e",
    CLOUDINARY_API_KEY: "local-e2e",
    CLOUDINARY_API_SECRET: "local-e2e",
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
  async function insert(table, row) {
    const [result] = await connection.query("INSERT INTO " + table + " SET ?", [row]);
    return result.insertId;
  }
  async function seedUser(label, userRole) {
    const email = "e2e-cms-api-" + label + "-" + tag + "@example.test";
    const userProfileId = await insert("tb_user_profile", {
      fullName: "E2E " + label,
      phoneNumber: "0912345678",
    });
    const id = await insert("tb_user_default", {
      email,
      password: hash,
      userRole,
      status: 0,
      isEmailVerified: 1,
      userProfileId,
    });
    return { id, email };
  }

  const admin = await seedUser("admin", 0);
  const otherAdmin = await seedUser("other-admin", 0);
  const owner = await seedUser("owner", 1);
  const customer = await seedUser("customer", 2);
  const stranger = await seedUser("stranger", 2);

  const type = (name, code, isActive) =>
    insert("tb_location_type", { name, code, typeUnit: "phòng", isActive });
  await type("Villa", "VILLA", 1);
  const retiredType = await type("Homestay", "HOME", 0);
  await type("Lều trại", "TENT", 0);
  await insert("tb_service", { name: "Wi-Fi", isActive: 1 });
  await insert("tb_service", { name: "Bồn tắm", isActive: 0 });

  async function place(name, extra) {
    const locationAddressId = await insert("tb_location_address", {
      fullAddress: "10 Test St",
      normalFullAddress: "10 test st",
      province: "Hà Nội",
      district: "Tây Hồ",
      country: "Việt Nam",
      lat: 21.05,
      lng: 105.82,
    });
    return insert("tb_location", {
      name,
      description: "Test",
      price: 1000000,
      priceUnit: "đêm",
      hourlyPrice: 200000,
      nightlyPrice: 1000000,
      minHours: 2,
      bufferMinutes: 30,
      area: 60,
      maxGuestCount: 4,
      quantity: 9,
      isActive: 1,
      isLocked: 0,
      ownerId: owner.id,
      locationTypeId: retiredType,
      locationAddressId,
      ...extra,
    });
  }
  const locationId = await place("Nhà Đang Mở", {});
  await place("Nhà Bị Khóa", { isLocked: 1, isActive: 0 });

  let codes = 0;
  /** A 3-hour stay that starts `hours` from now. */
  function booking(user, status, hours) {
    const at = (h) => new Date(Date.now() + h * 3_600_000);
    return insert("tb_booking", {
      userId: user.id,
      locationId,
      bookingCode: "E2E-" + String(++codes).padStart(4, "0"),
      bookingType: "HOURLY",
      startDate: at(hours),
      endDate: at(hours + 3),
      startTime: at(hours),
      endTime: at(hours + 3),
      roomNumber: 1,
      status,
      totalAmount: 600000,
      currency: "vnd",
    });
  }
  await booking(customer, 2, 24); // E2E-0001: contact open
  await booking(stranger, 2, 120); // E2E-0002: contact opens in two days

  async function refund(refundAmount, extra = {}) {
    const bookingId = await booking(customer, 3, 48);
    const id = await insert("tb_refund_request", {
      userId: customer.id,
      bookingId,
      paymentId: 999000 + bookingId, // no payment row: nothing else to settle
      totalAmount: refundAmount,
      refundAmount,
      cancellationFee: 0,
      refundPercentage: 100,
      bankName: "Vietcombank",
      accountNumber: "0011223344",
      accountHolder: "NGUYEN VAN A",
      status: "PENDING",
      ...extra,
    });
    return { id, code: "E2E-" + String(codes).padStart(4, "0") };
  }
  const refunds = {
    pay: await refund(111000),
    held: await refund(222000, { status: "MANUAL", manualBy: otherAdmin.id }),
    ask: await refund(333000),
  };
  // More than one page, so that searching only the loaded rows would fail.
  for (let i = 0; i < 12; i += 1) await refund(500000 + i);

  const extra = await extension?.seed({
    connection,
    insert,
    booking: (status, hours = 48) => booking(customer, status, hours),
    seedUser,
    admin,
    owner,
    customer,
  });

  phase = "boot nest";
  const { initializeTransactionalContext } = backendRequire("typeorm-transactional");
  initializeTransactionalContext();
  const { NestFactory } = backendRequire("@nestjs/core");
  const { ValidationPipe } = backendRequire("@nestjs/common");
  const { AppModule } = backendRequire("./dist/app.module");
  // No mail or push may leave this machine.
  const { MailService } = backendRequire("./dist/services/mail.service");
  MailService.prototype.sendMail = async () => undefined;
  app = await NestFactory.create(AppModule, { logger: false });
  app.enableCors({ origin: true, credentials: true });
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
  await extension?.boot(app, backendRequire);
  await app.listen(Number(url.port), "127.0.0.1");

  tell({ type: "ready", admin, owner, customer, password, locationId, refunds, ...extra });
}

process.on("message", (msg) => {
  // Runs one statement for the test: acts for a guest, or reads what was saved.
  if (msg?.sql) {
    connection.query(msg.sql, msg.values).then(
      ([rows]) => tell({ type: "rows", rows }),
      (err) => tell({ type: "failed", phase: "sql", code: err?.code }),
    );
  }
  if (msg?.fake) {
    extension.onMessage(msg.fake);
    tell({ type: "rows", rows: [] });
  }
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

/**
 * Refunds, owner payouts and a stand-in for the payOS payout channel, added to
 * the shared live backend. No request may reach the real channel: real money.
 */
const { randomUUID } = require("node:crypto");

const bank = { bankBin: "970436", accountNumber: "1111122222", accountHolder: "CHU HAI" };
const ago = (hours) => new Date(Date.now() - hours * 3_600_000);

let gateway;
const calls = [];
const accepted = new Map();

async function seed({ connection, insert, booking, seedUser, admin, owner, customer }) {
  // Only the rows below may be in the lists.
  await connection.query("DELETE FROM tb_refund_request");
  await connection.query("UPDATE tb_user_profile SET fullName = 'E2E Chủ Một' WHERE fullName = 'E2E owner'");

  async function refund(refundAmount, extra = {}) {
    const bookingId = await booking(3);
    const paymentId = await insert("tb_payment", {
      userId: customer.id,
      bookingId,
      payosOrderCode: 7000 + bookingId,
      amount: refundAmount,
      status: 3,
      paidAt: new Date(),
    });
    return insert("tb_refund_request", {
      userId: customer.id,
      bookingId,
      paymentId,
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
  }
  const refunds = {
    sent: await refund(101000),
    unknownBank: await refund(102000, { bankName: "Ngân hàng lạ" }),
    changed: await refund(103000),
    batch: await refund(104000),
    badAccount: await refund(105000, { accountNumber: "12-34" }),
  };

  const second = await seedUser("owner-2", 1);
  await insert("tb_owner_bank_account", { ownerId: second.id, ...bank, changedAt: new Date() });
  async function payout(ownerId, amount, extra = {}, status = 3) {
    return insert("tb_owner_payout", {
      bookingId: await booking(status),
      ownerId,
      amount,
      history: "[]",
      ...extra,
    });
  }
  /** A payout whose automatic transfer got no clear answer, or was not sent. */
  async function running(amount, transfer) {
    const id = await payout(second.id, amount, {
      status: "PROCESSING",
      claimVersion: 1,
      claimedBy: admin.id,
      claimedAt: ago(30),
      ...bank,
    });
    const reference = "OP-" + id + "-1-e2e";
    await insert("tb_bank_transfer", {
      kind: "OWNER_PAYOUT",
      sourceId: id,
      attempt: 1,
      lockKey: "OWNER_PAYOUT:" + id,
      referenceId: reference,
      idempotencyKey: randomUUID(),
      amount,
      ...bank,
      approvedBy: admin.id,
      ...transfer,
    });
    return { id, reference };
  }
  const stuck = (hours) => ({
    status: "SENDING",
    sendCount: 3,
    channel: "channel-e2e",
    sentAt: ago(hours),
    alertedAt: ago(hours / 2),
  });
  const payouts = {
    manual: await payout(owner.id, 201000),
    batch: await payout(second.id, 202000),
    noShow: await payout(second.id, 203000, {}, 6),
    stuckSent: await running(204000, stuck(1)),
    stuckLost: await running(205000, stuck(1)),
    queued: await running(206000, { status: "QUEUED", createdAt: ago(1) }),
  };
  return { transferIds: { refunds, payouts } };
}

async function boot(app, backendRequire) {
  const { PayosPayoutService } = backendRequire("./dist/services/payos-payout.service");
  gateway = app.get(PayosPayoutService, { strict: false });
  if (gateway.payos !== null) throw new Error("The real payout channel has keys");
  Object.assign(gateway, {
    // No channel until a test asks for one, so that nothing seeded is sent.
    channel: null,
    balance: 50_000_000,
    async create(request) {
      calls.push(request);
      const result = {
        id: "gw-" + randomUUID(),
        referenceId: request.referenceId,
        state: "SUCCEEDED",
        transactions: [
          {
            state: "SUCCEEDED",
            amount: request.amount,
            bankBin: request.bankBin,
            accountNumber: request.accountNumber,
            recipientName: null,
            bankReference: "FT-AUTO-" + calls.length,
            errorMessage: null,
          },
        ],
      };
      accepted.set(request.referenceId, result);
      return result;
    },
    async findByReference(reference) {
      const found = accepted.get(reference);
      return found ? [found] : [];
    },
    async get(id) {
      return [...accepted.values()].find((row) => row.id === id);
    },
    async getBalance() {
      return { balance: this.balance, accountNumber: "7000011111" };
    },
  });
}

const onMessage = (change) => Object.assign(gateway, change);

module.exports = { seed, boot, onMessage };

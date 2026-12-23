/** Finished stays in two months, places and owners, added to the shared live backend. */
async function seed({ connection, insert, booking, seedUser, owner, customer }) {
  const now = new Date();
  // The backend keeps instants in UTC; this connection would write local time.
  const utc = (date) => date.toISOString().slice(0, 19).replace("T", " ");
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 15, 12);
  const other = await seedUser("owner-2", 1);

  const [[template]] = await connection.query("SELECT * FROM tb_location ORDER BY id LIMIT 1");
  const place = (name, ownerId, extra = {}) =>
    insert("tb_location", { ...template, id: undefined, name, ownerId, ...extra });
  const first = await place("Nhà Báo Cáo A", owner.id);
  // Owners must still find the past money of a place that is locked now.
  const second = await place("Nhà Báo Cáo B", owner.id, { isLocked: 1, isActive: 0 });
  const foreign = await place("Nhà Chủ Khác", other.id);

  /** The owner earns what the guest pays on site, the platform the deposit. */
  async function stay(locationId, date, totalAmount, deposit) {
    const at = utc(date);
    const id = await booking(4);
    await connection.query("UPDATE tb_booking SET ? WHERE id = ?", [
      { locationId, totalAmount, quotedDepositAmount: deposit, checkedOutAt: at, createdAt: at },
      id,
    ]);
    await insert("tb_payment", {
      userId: customer.id,
      bookingId: id,
      payosOrderCode: 8000 + id,
      amount: deposit,
      status: 1,
      paidAt: at,
    });
  }
  await stay(first, now, 1_000_000, 100_000);
  await stay(first, lastMonth, 2_000_000, 200_000);
  await stay(second, lastMonth, 3_000_000, 300_000);
  await stay(foreign, lastMonth, 4_000_000, 400_000);
  return { reportPlaces: { first, second, foreign } };
}

module.exports = { seed, boot: async () => undefined };

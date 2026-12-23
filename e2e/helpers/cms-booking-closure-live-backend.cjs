/** Bookings to cancel, report and decide, added to the shared live backend. */

// The backend reads UTC, whatever the time zone of this connection.
const utc = (hours) =>
  new Date(Date.now() + hours * 3_600_000).toISOString().slice(0, 19).replace("T", " ");

const UNPAID = 0;
const PAID = 1;

async function seed({ connection, insert, owner, customer }) {
  // Only the rows below may be in the lists.
  for (const table of ["tb_refund_request", "tb_booking"]) {
    await connection.query("DELETE FROM " + table);
  }
  const [[model]] = await connection.query("SELECT * FROM tb_location WHERE name = 'Nhà Đang Mở'");
  const place = (name) => insert("tb_location", { ...model, id: undefined, name });

  let sequence = 0;
  /** A 3-hour stay that ends `endsIn` hours from now, with a deposit of 150.001. */
  async function booking(locationId, status, endsIn, extra = {}) {
    const bookingCode = "E2E-BC-" + String(++sequence).padStart(2, "0");
    const startTime = utc(endsIn - 3);
    const endTime = utc(endsIn);
    const id = await insert("tb_booking", {
      userId: customer.id,
      locationId,
      bookingCode,
      bookingType: "HOURLY",
      startDate: startTime.slice(0, 10),
      endDate: endTime.slice(0, 10),
      startTime,
      endTime,
      roomNumber: 1,
      status,
      totalAmount: 600000,
      quotedDepositAmount: 150001,
      currency: "vnd",
      holdExpiresAt: utc(1),
      ...extra,
    });
    const unpaid = status < 2;
    await insert("tb_payment", {
      userId: customer.id,
      bookingId: id,
      payosOrderCode: 5000 + id,
      amount: 150001,
      status: unpaid ? UNPAID : PAID,
      paidAt: unpaid ? null : utc(-1),
      // Already closed, so that cancelling does not call payOS.
      linkClosedAt: utc(-1),
    });
    return { id, code: bookingCode };
  }

  const main = await place("Nhà Một");
  const full = await place("Nhà Hai");
  const kept = await place("Nhà Ba");
  const disputed = () =>
    booking(main, 6, -2, {
      noShowState: "DISPUTED",
      noShowAt: utc(-1),
      noShowBy: owner.id,
      arrivalNote: "Tôi có ảnh tại quầy",
    });

  return {
    bookings: {
      paid: await booking(main, 2, 48),
      paying: await booking(main, 1, 48),
      ending: await booking(main, 2, 48),
      absent: await booking(main, 2, -1),
      notCome: await disputed(),
      stayed: await disputed(),
      upcomingPaid: await booking(full, 2, 48),
      upcomingUnpaid: await booking(full, 1, 50),
      staying: await booking(full, 5, 1),
      kept: await booking(kept, 2, 48),
    },
  };
}

module.exports = { seed, boot: async () => undefined };

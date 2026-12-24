/** Makes the shared owner an approved one, for the shared live backend. */
async function seed({ connection, insert, owner, admin }) {
  await connection.query("UPDATE tb_user_default SET ownerRequestStatus = 2 WHERE id = ?", [owner.id]);
  await insert("tb_owner_application", {
    userId: owner.id,
    businessName: "Nhà Chủ E2E",
    businessAddress: "10 Test St",
    status: "APPROVED",
    reviewedBy: admin.id,
    reviewedAt: new Date(),
  });
}

module.exports = { seed, boot: async () => undefined };

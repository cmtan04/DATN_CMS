/** An open location with an image and a service turned off, for the shared live backend. */
async function seed({ connection, insert }) {
  const [[model]] = await connection.query("SELECT * FROM tb_location WHERE name = 'Nhà Đang Mở'");
  const [[type]] = await connection.query("SELECT id FROM tb_location_type WHERE code = 'VILLA'");
  const services = [];
  for (const name of ["Bếp", "Hồ bơi"]) {
    services.push(await insert("tb_service", { name, isActive: 1 }));
  }
  const placeId = await insert("tb_location", {
    ...model,
    id: undefined,
    name: "Nhà Xin Mở",
    locationTypeId: type.id,
  });
  await insert("tb_location_media", {
    locationId: placeId,
    type: "image",
    url: "https://img.test/old.jpg",
    displayOrder: 1,
  });
  await insert("tb_location_service", { locationId: placeId, serviceId: services[0], isFree: 1, isActive: 1 });
  await insert("tb_location_service", { locationId: placeId, serviceId: services[1], isFree: 1, isActive: 0 });
  return { placeId, services };
}

module.exports = { seed, boot: async () => undefined };

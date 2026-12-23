import { expect, it } from "vitest";
import { offeredTypes } from "./useCreateLocationWorkflow";

const type = (id: number, isActive?: boolean) => ({
  id,
  name: `Loại ${id}`,
  code: `T${id}`,
  canHaveMultiLocation: 1 as const,
  isActive,
});

it("offers active types, plus the inactive one the location already has", () => {
  const types = [type(1, true), type(2, false), type(3, false), type(4)];

  expect(offeredTypes(types).map(({ id }) => id)).toEqual([1, 4]);
  expect(offeredTypes(types, 2).map(({ name }) => name)).toEqual([
    "Loại 1",
    "Loại 2 (đã ngừng)",
    "Loại 4",
  ]);
});

import { expect, it } from "vitest";
import { nightlyPriceOf } from "./rentalPrice";

it("never reads an hourly price as a nightly one", () => {
  expect(nightlyPriceOf({ amount: 150000, hourlyPrice: 150000 })).toBeUndefined();
  expect(
    nightlyPriceOf({ amount: 900000, hourlyPrice: 150000, nightlyPrice: 900000 }),
  ).toBe(900000);
  // Places from before the two price columns only have the one price.
  expect(nightlyPriceOf({ amount: 800000, hourlyPrice: null })).toBe(800000);
});

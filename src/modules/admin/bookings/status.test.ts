import { expect, it } from "vitest";
import { bookingActions, statusOf, toApiStatus } from "./status";

it.each([
  [0, null, true, false],
  [1, null, true, false],
  [2, null, true, false],
  [3, null, false, false],
  [4, null, false, false],
  [5, null, true, false],
  [6, "WAITING_GUEST", true, false],
  [6, "DISPUTED", true, true],
  [6, "CLOSED", false, false],
] as const)("allows for status %i %s: cancel %s, decide %s", (status, noShowState, cancel, decide) => {
  expect(bookingActions({ status, noShowState })).toEqual({ cancel, decide });
});

it("maps the filter in the URL to the API's numbers", () => {
  expect(toApiStatus("created")).toBe(0);
  expect(toApiStatus("pending")).toBe(1);
  expect(toApiStatus("no_show")).toBe(6);
  expect(toApiStatus(undefined)).toBeUndefined();
  expect(statusOf(9).label).toBe("#9");
});

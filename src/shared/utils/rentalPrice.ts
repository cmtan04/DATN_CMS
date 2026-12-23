import type { LocationRecord } from "@shared/types";

/**
 * `amount` is the nightly price only on places without an hourly price: a
 * place rented by the hour only keeps its hourly price there.
 */
export const nightlyPriceOf = ({
  amount,
  hourlyPrice,
  nightlyPrice,
}: Pick<LocationRecord, "amount" | "hourlyPrice" | "nightlyPrice">) =>
  nightlyPrice ?? (hourlyPrice ? undefined : amount);

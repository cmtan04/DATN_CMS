import { useCallback, useState } from "react";
import { isOutcomeUnknown } from "@shared/utils";

/**
 * Remembers failed actions on money for as long as the page is open, so that
 * closing and reopening a row does not make old data look current.
 */
export function useUnconfirmed() {
  const [failedAt, setFailedAt] = useState(0);
  const [unknownIds, setUnknownIds] = useState<ReadonlySet<number>>(new Set());

  const report = useCallback((error: unknown, ids: number[]) => {
    setFailedAt(Date.now());
    if (isOutcomeUnknown(error)) {
      setUnknownIds((previous) => new Set([...previous, ...ids]));
    }
  }, []);

  return {
    report,
    /**
     * Whether data read at `readAt` is older than the last failure. A failed
     * or paused read keeps its old `dataUpdatedAt`, so it stays out of date.
     */
    isStale: (readAt: number) => failedAt > 0 && readAt <= failedAt,
    /**
     * Whether an action on this row got no answer. Reading the row again does
     * not settle it: the API may still be working on the request.
     */
    isUnknown: (id: number) => unknownIds.has(id),
  };
}

export type Unconfirmed = ReturnType<typeof useUnconfirmed>;

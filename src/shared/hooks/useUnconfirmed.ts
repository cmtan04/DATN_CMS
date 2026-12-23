import { useCallback, useState } from "react";
import { isOutcomeUnknown } from "@shared/utils";

/**
 * Remembers actions on money for as long as the page is open, so that closing
 * and reopening a row does not make data read before them look current.
 */
export function useUnconfirmed() {
  const [changedAt, setChangedAt] = useState(0);
  const [unknownIds, setUnknownIds] = useState<ReadonlySet<number>>(new Set());

  const report = useCallback((error: unknown, ids: number[]) => {
    setChangedAt(Date.now());
    if (isOutcomeUnknown(error)) {
      setUnknownIds((previous) => new Set([...previous, ...ids]));
    }
  }, []);

  /** An action succeeded: what was read before it is out of date. */
  const changed = useCallback(() => setChangedAt(Date.now()), []);

  /** These rows were seen in a state that tells how the action ended. */
  const settle = useCallback((ids: number[]) => {
    setUnknownIds((previous) =>
      ids.some((id) => previous.has(id))
        ? new Set([...previous].filter((id) => !ids.includes(id)))
        : previous,
    );
  }, []);

  return {
    /** `ids` are the rows that may be paid because of the failed action. */
    report,
    changed,
    settle,
    /**
     * Whether data read at `readAt` is older than the last action. A failed
     * or paused read keeps its old `dataUpdatedAt`, so it stays out of date.
     */
    isStale: (readAt: number) => changedAt > 0 && readAt <= changedAt,
    /**
     * Whether an action on this row got no answer. Reading the row again does
     * not settle it: the API may still be working on the request.
     */
    isUnknown: (id: number) => unknownIds.has(id),
  };
}

export type Unconfirmed = ReturnType<typeof useUnconfirmed>;

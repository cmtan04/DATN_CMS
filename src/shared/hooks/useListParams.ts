import type { TablePaginationConfig } from "antd/es/table";
import { useCallback, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import type { SectionToolbarConfig, SortOrder } from "@shared/types";

const DEFAULT_LIMIT = 10;

const positiveInt = (value: string | null, fallback: number) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

type ParamValue = string | number | null | undefined;

/**
 * Keeps search, filters, sorting and paging of a list in the URL. The result
 * fits the props of `DataToolbar` and `DataTable`.
 */
export function useListParams(config: SectionToolbarConfig, maxLimit = 100) {
  const [searchParams, setSearchParams] = useSearchParams();

  const page = positiveInt(searchParams.get("page"), 1);
  const limit = Math.min(
    positiveInt(searchParams.get("limit"), DEFAULT_LIMIT),
    maxLimit,
  );
  const keyword = searchParams.get("search")?.trim() ?? "";
  // The API refuses an unknown sort, so a mistyped URL gets the default one.
  const { sortBy, sortOrder } =
    config.sortOptions.find(
      (option) =>
        option.sortBy === searchParams.get("sortBy") &&
        option.sortOrder === searchParams.get("sortOrder"),
    ) ?? config.defaultSort;

  const filterValues = useMemo(
    () =>
      Object.fromEntries(
        (config.filters ?? []).map(({ key, options }) => {
          const value = searchParams.get(key) || undefined;
          // The API may refuse a value it does not know. Without options here
          // (they are loaded elsewhere) there is nothing to check against.
          const known =
            options.length === 0 ||
            options.some((option) => String(option.value) === value);
          return [key, known ? value : undefined];
        }),
      ) as Record<string, string | undefined>,
    [config, searchParams],
  );

  const update = useCallback(
    (updates: Record<string, ParamValue>) =>
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          Object.entries(updates).forEach(([key, value]) => {
            if (value === undefined || value === null || value === "") {
              next.delete(key);
            } else {
              next.set(key, String(value));
            }
          });
          return next;
        },
        { replace: true },
      ),
    [setSearchParams],
  );

  return {
    page,
    limit,
    keyword,
    sortBy,
    sortOrder,
    filterValues,
    update,
    onSearchChange: (value: string) =>
      update({ search: value.trim(), page: undefined }),
    onFilterChange: (key: string, value?: ParamValue) =>
      update({ [key]: value, page: undefined }),
    onSortChange: (nextSortBy: string, nextSortOrder: SortOrder) =>
      update({ sortBy: nextSortBy, sortOrder: nextSortOrder, page: undefined }),
    onTableChange: ({ current, pageSize }: TablePaginationConfig) =>
      update({
        // Another page size makes the old page number meaningless.
        page: pageSize === limit ? current : undefined,
        limit: pageSize,
      }),
  };
}

/** Returns to the last page that still has rows, e.g. after handling the last one. */
export function useKeepPageInRange(
  { page, update }: Pick<ReturnType<typeof useListParams>, "page" | "update">,
  totalPages?: number,
) {
  const lastPage = totalPages === undefined ? page : Math.max(1, totalPages);

  useEffect(() => {
    if (page > lastPage) update({ page: lastPage });
  }, [page, lastPage, update]);
}

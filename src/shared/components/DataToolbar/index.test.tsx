import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { DataToolbar } from ".";

it("has no search box for a list that cannot be searched", () => {
  const config = {
    sortOptions: [],
    defaultSort: { sortBy: "createdAt", sortOrder: "DESC" as const },
  };
  const props = { onSearchChange: vi.fn(), onFilterChange: vi.fn(), onSortChange: vi.fn() };
  const { rerender } = render(<DataToolbar config={config} {...props} />);
  expect(screen.getByRole("searchbox")).toBeInTheDocument();
  rerender(<DataToolbar config={{ ...config, searchable: false }} {...props} />);
  expect(screen.queryByRole("searchbox")).toBeNull();
});

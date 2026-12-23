import { Input, Select } from "antd";
import { useState } from "react";
import type { SectionToolbarConfig, SortOrder } from "@shared/types";
import "./styles.scss";

export type ToolbarFilterValue = string | number | null | undefined;

export interface DataToolbarProps {
  config: SectionToolbarConfig;
  keyword?: string;
  filterValues?: Record<string, ToolbarFilterValue>;
  sortBy?: string;
  sortOrder?: SortOrder;
  onSearchChange: (value: string) => void;
  onFilterChange: (key: string, value?: ToolbarFilterValue) => void;
  onSortChange: (sortBy: string, sortOrder: SortOrder) => void;
  className?: string;
}

export function DataToolbar({
  config,
  keyword = "",
  filterValues = {},
  sortBy,
  sortOrder,
  onSearchChange,
  onFilterChange,
  onSortChange,
  className = "",
}: DataToolbarProps) {
  const [text, setText] = useState(keyword);
  const [shownKeyword, setShownKeyword] = useState(keyword);
  // The search may also be changed from outside, such as by a link.
  if (keyword !== shownKeyword) {
    setShownKeyword(keyword);
    setText(keyword);
  }

  const currentSortValue = `${sortBy || config.defaultSort.sortBy}_${
    sortOrder || config.defaultSort.sortOrder
  }`;

  const handleSortSelect = (value: string) => {
    const selected = config.sortOptions.find((opt) => opt.value === value);
    if (selected) {
      onSortChange(selected.sortBy, selected.sortOrder);
    } else {
      onSortChange(config.defaultSort.sortBy, config.defaultSort.sortOrder);
    }
  };

  return (
    <div className={`app-data-toolbar ${className}`.trim()}>
      <div className="app-data-toolbar__left">
        {config.searchable !== false && (
          <Input.Search
            allowClear
            placeholder={config.searchPlaceholder || "Tìm kiếm dữ liệu..."}
            value={text}
            onSearch={onSearchChange}
            onChange={(event) => {
              setText(event.target.value);
              if (!event.target.value) {
                onSearchChange("");
              }
            }}
            className="app-data-toolbar__search"
          />
        )}

        {config.filters?.map((filter) => (
          <Select
            key={filter.key}
            allowClear={filter.allowClear !== false}
            placeholder={filter.placeholder}
            value={filterValues[filter.key] ?? undefined}
            onChange={(val) => onFilterChange(filter.key, val)}
            options={filter.options}
            style={{ width: filter.width || "auto" }}
            className="app-data-toolbar__filter"
          />
        ))}
      </div>

      <div className="app-data-toolbar__right">
        {config.sortOptions.length > 0 ? (
          <div className="app-data-toolbar__sort">
            <Select
              value={currentSortValue}
              onChange={handleSortSelect}
              options={config.sortOptions.map((opt) => ({
                value: opt.value,
                label: opt.label,
              }))}
              className="app-data-toolbar__sort-select"
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}

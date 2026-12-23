export interface FilterOption {
  label: string;
  value: string | number;
}

export interface FilterConfigItem {
  key: string;
  placeholder: string;
  options: FilterOption[];
  allowClear?: boolean;
  width?: number | string;
}

export interface SortOptionItem {
  label: string;
  value: string;
  sortBy: string;
  sortOrder: "ASC" | "DESC";
}

export interface SectionToolbarConfig {
  searchPlaceholder?: string;
  /** False when the API cannot search this list. */
  searchable?: boolean;
  filters?: FilterConfigItem[];
  sortOptions: SortOptionItem[];
  defaultSort: { sortBy: string; sortOrder: "ASC" | "DESC" };
}

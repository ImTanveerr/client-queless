"use client";

import { type PaginationMeta } from "@/types/api.types";
import { type PaginationState } from "@tanstack/react-table";
import { useCallback, useMemo, useState } from "react";

interface UseClientDataTableOptions<TData> {
  data: TData[];
  /** Returns the text a row is searched by. */
  getSearchText: (row: TData) => string;
  pageSize?: number;
}

/**
 * Client-side search + pagination for backend endpoints that return a plain array
 * (no server-side paging). Produces props compatible with the shared <DataTable />.
 */
export const useClientDataTable = <TData,>({
  data,
  getSearchText,
  pageSize = 10,
}: UseClientDataTableOptions<TData>) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize });

  const filtered = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return data;
    return data.filter((row) => getSearchText(row).toLowerCase().includes(term));
  }, [data, getSearchText, searchTerm]);

  const totalPages = Math.max(Math.ceil(filtered.length / pagination.pageSize), 1);
  // Clamp in case the data shrank (e.g. after a delete or a new search).
  const pageIndex = Math.min(pagination.pageIndex, totalPages - 1);

  const rows = useMemo(
    () => filtered.slice(pageIndex * pagination.pageSize, (pageIndex + 1) * pagination.pageSize),
    [filtered, pageIndex, pagination.pageSize],
  );

  const meta: PaginationMeta = {
    page: pageIndex + 1,
    limit: pagination.pageSize,
    total: filtered.length,
    totalPages,
  };

  const onSearchChange = useCallback((value: string) => {
    setSearchTerm(value);
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  }, []);

  return {
    rows,
    meta,
    pagination: {
      state: { pageIndex, pageSize: pagination.pageSize },
      onPaginationChange: setPagination,
    },
    search: {
      // Constant on purpose: DataTable keys the search input on this value, so a changing
      // value would remount the input (and drop focus) on every keystroke.
      initialValue: "",
      debounceMs: 300,
      onDebouncedChange: onSearchChange,
    },
  };
};

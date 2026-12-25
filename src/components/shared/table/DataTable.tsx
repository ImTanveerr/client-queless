"use client";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { PaginationMeta } from "@/types/api.types";
import {
  Cell,
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  PaginationState,
  RowData,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, Inbox, Loader2, MoreHorizontal } from "lucide-react";
import { useEffect, useState } from "react";
import DataTableFilters, {
  DataTableFilterConfig,
  DataTableFilterValue,
  DataTableFilterValues,
} from "./DataTableFilters";
import DataTablePagination from "./DataTablePagination";
import DataTableSearch from "./DataTableSearch";

declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    /**
     * Where the column goes when rows are shown as cards (narrow screens).
     * Defaults: the first column is the card title, a column with an empty header is the footer,
     * everything else is a labelled field.
     */
    card?: "title" | "wide" | "footer" | "hidden";
  }
}

interface DataTableActions<TData> {
  onView?: (data: TData) => void;
  onEdit?: (data: TData) => void;
  onDelete?: (data: TData) => void;
}

interface DataTableProps<TData> {
  data: TData[];
  columns: ColumnDef<TData>[];
  actions?: DataTableActions<TData>;
  toolbarAction?: React.ReactNode;
  emptyMessage?: string;
  isLoading?: boolean;
  sorting?: {
    state: SortingState;
    onSortingChange: (state: SortingState) => void;
  };
  pagination?: {
    state: PaginationState;
    onPaginationChange: (state: PaginationState) => void;
  };
  search?: {
    initialValue?: string;
    placeholder?: string;
    debounceMs?: number;
    onDebouncedChange: (value: string) => void;
  };
  filters?: {
    configs: DataTableFilterConfig[];
    values: DataTableFilterValues;
    onFilterChange: (filterId: string, value: DataTableFilterValue | undefined) => void;
    onClearAll?: () => void;
  };
  meta?: PaginationMeta;
}

const headerText = (header: unknown) => (typeof header === "string" ? header : "");

const DataTable = <TData,>({
  data = [] as TData[],
  columns,
  actions,
  toolbarAction,
  emptyMessage,
  isLoading,
  sorting,
  pagination,
  search,
  filters,
  meta,
}: DataTableProps<TData>) => {
  const [hasHydrated, setHasHydrated] = useState(false);

  useEffect(() => {
    setHasHydrated(true);
  }, []);

  const hydratedIsLoading = hasHydrated ? Boolean(isLoading) : false;

  const renderActionsMenu = (rowData: TData) =>
    actions ? (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 shrink-0 p-0">
            <span className="sr-only">Open Menu</span>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {actions.onView && <DropdownMenuItem onClick={() => actions.onView?.(rowData)}>View</DropdownMenuItem>}
          {actions.onEdit && <DropdownMenuItem onClick={() => actions.onEdit?.(rowData)}>Edit</DropdownMenuItem>}
          {actions.onDelete && <DropdownMenuItem onClick={() => actions.onDelete?.(rowData)}>Delete</DropdownMenuItem>}
        </DropdownMenuContent>
      </DropdownMenu>
    ) : null;

  const tableColumns: ColumnDef<TData>[] = actions
    ? [
        ...columns,
        {
          id: "actions",
          header: "Actions",
          enableSorting: false,
          cell: ({ row }) => renderActionsMenu(row.original),
        },
      ]
    : columns;

  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Table is intentionally used here and React Compiler already skips memoization for this hook.
  const table = useReactTable({
    data,
    columns: tableColumns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualSorting: !!sorting,
    manualPagination: !!pagination,
    pageCount: pagination ? Math.max(meta?.totalPages ?? 0, 0) : undefined,
    state: {
      ...(sorting ? { sorting: sorting.state } : {}),
      ...(pagination ? { pagination: pagination.state } : {}),
    },
    onSortingChange: sorting
      ? (updater) => {
          const next = typeof updater === "function" ? updater(sorting.state) : updater;
          sorting.onSortingChange(next);
        }
      : undefined,
    onPaginationChange: pagination
      ? (updater) => {
          const next = typeof updater === "function" ? updater(pagination.state) : updater;
          pagination.onPaginationChange(next);
        }
      : undefined,
  });

  const rows = table.getRowModel()?.rows ?? [];
  const sortableColumns = table.getAllLeafColumns().filter((column) => column.getCanSort() && headerText(column.columnDef.header));
  const currentSort = table.getState().sorting?.[0];
  const sortSelectValue = currentSort ? `${currentSort.id}:${currentSort.desc ? "desc" : "asc"}` : "";

  const onSortSelect = (value: string) => {
    const [id, direction] = value.split(":");
    table.setSorting([{ id, desc: direction === "desc" }]);
  };

  const placement = (cell: Cell<TData, unknown>, index: number) => {
    const column = cell.column;
    if (column.id === "actions") return "menu" as const;
    const card = column.columnDef.meta?.card;
    if (card) return card;
    if (index === 0) return "title" as const;
    if (!headerText(column.columnDef.header)) return "footer" as const;
    return "field" as const;
  };

  const emptyState = (
    <div className="flex flex-col items-center justify-center gap-2 px-4 py-12 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
        <Inbox className="h-5 w-5" />
      </span>
      <p className="text-sm text-muted-foreground">{emptyMessage || "No data available."}</p>
    </div>
  );

  const paginationBar = pagination && (
    <DataTablePagination
      table={table}
      totalPages={meta?.totalPages}
      totalRows={meta?.total}
      isLoading={hydratedIsLoading}
    />
  );

  return (
    <div className="@container relative min-w-0">
      {hydratedIsLoading && (
        <div className="absolute inset-0 z-10 flex items-start justify-center rounded-2xl bg-background/60 pt-24 backdrop-blur-[2px]">
          <div className="flex items-center gap-2 rounded-full border bg-card px-4 py-2 text-sm text-muted-foreground shadow-sm">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            Loading…
          </div>
        </div>
      )}

      {(search || filters || toolbarAction) && (
        <div className="mb-4 flex flex-col gap-3 @2xl:flex-row @2xl:flex-wrap @2xl:items-start">
          {search && (
            <div className="w-full @2xl:w-auto @2xl:min-w-64 @2xl:flex-1 @4xl:max-w-sm">
              <DataTableSearch
                key={search.initialValue ?? ""}
                initialValue={search.initialValue}
                placeholder={search.placeholder}
                debounceMs={search.debounceMs}
                onDebouncedChange={search.onDebouncedChange}
                isLoading={hydratedIsLoading}
              />
            </div>
          )}

          {filters && (
            <div className="min-w-0 @2xl:flex-1">
              <DataTableFilters
                filters={filters.configs}
                values={filters.values}
                onFilterChange={filters.onFilterChange}
                onClearAll={filters.onClearAll}
                isLoading={hydratedIsLoading}
              />
            </div>
          )}

          {toolbarAction && (
            <div className="min-w-0 @2xl:ml-auto [&>*]:max-w-full">{toolbarAction}</div>
          )}
        </div>
      )}

      {/* Wide containers: a regular table. */}
      <div className="hidden overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[0_1px_2px_0_rgb(15_23_42/0.04)] @3xl:block">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((hg) => (
              <TableRow key={hg.id}>
                {hg.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    className={header.column.id === "actions" ? "sticky right-0 z-[1] w-12 bg-[color-mix(in_oklab,var(--muted)_50%,var(--card))] text-right shadow-[-8px_0_8px_-8px_rgb(15_23_42/0.12)]" : undefined}
                  >
                    {header.isPlaceholder ? null : header.column.getCanSort() ? (
                      <Button
                        variant="ghost"
                        className="h-auto cursor-pointer p-0 text-xs font-semibold uppercase tracking-wide hover:bg-transparent hover:text-foreground focus-visible:ring-0"
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {header.column.getIsSorted() === "asc" ? (
                          <ArrowUp className="ml-1 h-3.5 w-3.5" />
                        ) : header.column.getIsSorted() === "desc" ? (
                          <ArrowDown className="ml-1 h-3.5 w-3.5" />
                        ) : (
                          <ArrowUpDown className="ml-1 h-3.5 w-3.5 opacity-40" />
                        )}
                      </Button>
                    ) : (
                      flexRender(header.column.columnDef.header, header.getContext())
                    )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.length ? (
              rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={cn(
                        "whitespace-normal",
                        cell.column.id === "actions" &&
                          "sticky right-0 z-[1] bg-card text-right shadow-[-8px_0_8px_-8px_rgb(15_23_42/0.12)]",
                      )}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={tableColumns.length} className="p-0">
                  {emptyState}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        {paginationBar}
      </div>

      {/* Narrow containers: one card per row, every column labelled. */}
      <div className="@3xl:hidden">
        {sorting && sortableColumns.length > 0 && rows.length > 1 && (
          <div className="mb-3 flex items-center justify-end gap-2 text-sm text-muted-foreground">
            <span className="shrink-0">Sort by</span>
            <Select value={sortSelectValue} onValueChange={onSortSelect} disabled={hydratedIsLoading}>
              <SelectTrigger className="h-9 w-auto min-w-40 bg-card" aria-label="Sort by">
                <SelectValue placeholder="Default" />
              </SelectTrigger>
              <SelectContent align="end">
                {sortableColumns.flatMap((column) => {
                  const label = headerText(column.columnDef.header);
                  return [
                    <SelectItem key={`${column.id}:asc`} value={`${column.id}:asc`}>{label} ↑</SelectItem>,
                    <SelectItem key={`${column.id}:desc`} value={`${column.id}:desc`}>{label} ↓</SelectItem>,
                  ];
                })}
              </SelectContent>
            </Select>
          </div>
        )}

        {rows.length ? (
          <ul className="space-y-3">
            {rows.map((row) => {
              const cells = row.getVisibleCells().map((cell, index) => ({ cell, place: placement(cell, index) }));
              const title = cells.filter((c) => c.place === "title");
              const fields = cells.filter((c) => c.place === "field" || c.place === "wide");
              const footer = cells.filter((c) => c.place === "footer");
              const hasMenu = cells.some((c) => c.place === "menu");

              return (
                <li
                  key={row.id}
                  className="rounded-2xl border border-border/70 bg-card p-4 shadow-[0_1px_2px_0_rgb(15_23_42/0.04)]"
                >
                  {(title.length > 0 || hasMenu) && (
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1 [overflow-wrap:anywhere]">
                        {title.map(({ cell }) => (
                          <div key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</div>
                        ))}
                      </div>
                      {hasMenu && <div className="-mr-2 -mt-1">{renderActionsMenu(row.original)}</div>}
                    </div>
                  )}

                  {fields.length > 0 && (
                    <dl
                      className={cn(
                        "grid grid-cols-2 gap-x-4 gap-y-3 @lg:grid-cols-3",
                        (title.length > 0 || hasMenu) && "mt-3 border-t border-border/60 pt-3",
                      )}
                    >
                      {fields.map(({ cell, place }) => (
                        <div key={cell.id} className={cn("min-w-0", place === "wide" && "col-span-2 @lg:col-span-3")}>
                          <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                            {headerText(cell.column.columnDef.header)}
                          </dt>
                          <dd className="mt-1 text-sm [overflow-wrap:anywhere] [&_.whitespace-nowrap]:whitespace-normal [&_.truncate]:whitespace-normal">
                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}

                  {footer.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/60 pt-3 [&:not(:has(>div:not(:empty)))]:hidden">
                      {footer.map(({ cell }) => (
                        <div key={cell.id} className="min-w-0">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </div>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="rounded-2xl border border-border/70 bg-card">{emptyState}</div>
        )}

        {paginationBar && (
          <div className="mt-3 overflow-hidden rounded-2xl border border-border/70 bg-card [&>div]:border-t-0">
            {paginationBar}
          </div>
        )}
      </div>
    </div>
  );
};

export default DataTable;

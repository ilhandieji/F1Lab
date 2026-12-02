import type { ReactNode } from "react";

export type DataColumn<T> = {
  key: string;
  header: ReactNode;
  cell: (row: T, index: number) => ReactNode;
  align?: "start" | "end" | "center";
  className?: string;
};

type DataTableProps<T> = {
  columns: readonly DataColumn<T>[];
  rows: readonly T[];
  rowKey: (row: T, index: number) => string;
  caption?: string;
  minWidth?: string;
  emptyText?: string;
};

const alignClass = { start: "text-start", end: "text-end", center: "text-center" } as const;

/** Scrollable results table. Numbers stay LTR inside RTL pages. */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  caption,
  minWidth = "40rem",
  emptyText,
}: DataTableProps<T>) {
  if (rows.length === 0 && emptyText) {
    return <p className="text-sm text-white/70">{emptyText}</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table dir="ltr" className="w-full border-collapse text-sm" style={{ minWidth }}>
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        <thead>
          <tr className="text-xs font-bold uppercase tracking-[0.12em] text-white/70">
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={`pb-2 pe-3 align-bottom font-bold ${alignClass[column.align ?? "start"]} ${column.className ?? ""}`}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={rowKey(row, index)} className="border-t border-white/10">
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={`py-2.5 pe-3 align-middle ${alignClass[column.align ?? "start"]} ${column.className ?? ""}`}
                >
                  {column.cell(row, index)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

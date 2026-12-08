import type { ReactNode } from "react";

export interface Column<T> {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  align?: "left" | "right";
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  footer,
  maxHeight = "28rem",
  caption,
}: {
  columns: Column<T>[];
  rows: readonly T[];
  rowKey: (row: T, index: number) => string | number;
  footer?: ReactNode;
  maxHeight?: string;
  caption?: string;
}) {
  return (
    <div
      className="overflow-auto rounded-lg border border-slate-200"
      style={{ maxHeight }}
    >
      <table className="min-w-full text-sm tabular">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="sticky top-0 z-10 bg-slate-50">
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                className={`whitespace-nowrap border-b border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 ${
                  c.align === "left" ? "text-left" : "text-right"
                }`}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td
                colSpan={columns.length}
                className="px-3 py-6 text-center text-slate-500"
              >
                Enter valid inputs to build the schedule.
              </td>
            </tr>
          )}
          {rows.map((row, i) => (
            <tr
              key={rowKey(row, i)}
              className="odd:bg-white even:bg-slate-50/60 hover:bg-blue-50/50"
            >
              {columns.map((c) => (
                <td
                  key={c.key}
                  className={`whitespace-nowrap border-b border-slate-100 px-3 py-1.5 text-slate-800 ${
                    c.align === "left" ? "text-left" : "text-right"
                  }`}
                >
                  {c.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {footer && (
          <tfoot className="sticky bottom-0 bg-slate-100 font-semibold">
            {footer}
          </tfoot>
        )}
      </table>
    </div>
  );
}

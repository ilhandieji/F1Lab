import type { QueryResult } from "@/lib/playground/duckdb";

const DISPLAY_LIMIT = 500;

function display(value: unknown) {
  if (value === null || value === undefined) return <span className="text-white/30">null</span>;
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export function ResultsTable({ result, label }: { result: Pick<QueryResult, "columns" | "rows">; label: string }) {
  const rows = result.rows.slice(0, DISPLAY_LIMIT);
  return (
    <div className="max-h-[32rem] overflow-auto rounded-xl border border-white/10" dir="ltr">
      <table className="w-full border-collapse text-xs" aria-label={label}>
        <thead className="sticky top-0 bg-[#111217]">
          <tr>
            {result.columns.map((column) => (
              <th key={column} scope="col" className="whitespace-nowrap border-b border-white/10 px-3 py-2 text-start font-bold text-white/70">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className="border-b border-white/5 hover:bg-white/5">
              {result.columns.map((column) => (
                <td key={column} className="whitespace-nowrap px-3 py-1.5 tabular-nums text-white/85">
                  {display(row[column])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

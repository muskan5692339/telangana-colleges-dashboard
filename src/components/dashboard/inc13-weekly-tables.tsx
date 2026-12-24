"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { metricTone, type MetricTone } from "@/lib/inc13/config";
import { latestChangePp, type MetricCell, type WeeklyMetricTable } from "@/lib/inc13/weekly-metrics";

const TONE_STYLE: Record<MetricTone, { background: string; color: string }> = {
  green: { background: "#d8f3dc", color: "#1b4332" },
  yellow: { background: "#fff3bf", color: "#7c4a03" },
  orange: { background: "#ffe0c2", color: "#7a3e00" },
  red: { background: "#ffd6d6", color: "#7f1d1d" },
  missing: { background: "#e7ebef", color: "#5c6b7a" },
};

const WINDOWS = [
  { id: "2", label: "Last 2 weeks" },
  { id: "4", label: "Last 4 weeks" },
  { id: "8", label: "Last 8 weeks" },
  { id: "12", label: "Last 12 weeks" },
  { id: "all", label: "All weeks" },
];

function formatPct(pct: number | null) {
  if (pct == null || !Number.isFinite(pct)) return "—";
  return `${pct.toFixed(1)}%`;
}

function formatChange(pp: number | null) {
  if (pp == null || !Number.isFinite(pp)) return "—";
  const rounded = Math.round(pp * 10) / 10;
  const arrow = rounded > 0 ? "↑" : rounded < 0 ? "↓" : "→";
  return `${arrow} ${Math.abs(rounded).toFixed(1)}`;
}

function csvEscape(value: string) {
  if (/[",\n]/.test(value)) return `"${value.replaceAll('"', '""')}"`;
  return value;
}

function downloadCsv(filename: string, rows: string[][]) {
  const body = rows.map((row) => row.map(csvEscape).join(",")).join("\n");
  const blob = new Blob([body], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function visibleSlice<T>(items: T[], windowSize: string) {
  if (windowSize === "all") return items;
  const count = Number(windowSize);
  if (!Number.isFinite(count) || count <= 0) return items;
  return items.slice(-count);
}

function WeeklyTable({
  table,
  windowSize,
  collegeHrefBase,
}: {
  table: WeeklyMetricTable;
  windowSize: string;
  collegeHrefBase: string;
}) {
  const [sortId, setSortId] = useState("name");
  const [direction, setDirection] = useState<"asc" | "desc">("asc");
  const columns = visibleSlice(table.columns, windowSize);

  const rows = useMemo(() => {
    const start = table.columns.length - columns.length;
    const prepared = table.rows.map((row) => {
      const cells = row.cells.slice(start);
      return { ...row, cells, changePp: latestChangePp(cells.map((cell) => cell.pct)) };
    });
    prepared.sort((a, b) => {
      if (sortId === "name") {
        const compared = a.name.localeCompare(b.name, "en");
        return direction === "asc" ? compared : -compared;
      }
      if (sortId === "change") {
        return compareNumber(a.changePp, b.changePp, direction);
      }
      const index = columns.findIndex((column) => column.id === sortId);
      const left = index >= 0 ? a.cells[index]?.pct ?? null : null;
      const right = index >= 0 ? b.cells[index]?.pct ?? null : null;
      return compareNumber(left, right, direction);
    });
    return prepared;
  }, [columns, direction, sortId, table.columns.length, table.rows]);

  const missingNote =
    table.id === "attendance"
      ? columns
          .map((column, index) => {
            const missing = rows.reduce((sum, row) => sum + (row.cells[index]?.missingStudents ?? 0), 0);
            return missing > 0 ? `${column.label}: ${missing} students with no recorded value` : null;
          })
          .filter((part): part is string => part != null)
      : [];

  function toggle(id: string) {
    if (sortId === id) setDirection((value) => (value === "asc" ? "desc" : "asc"));
    else {
      setSortId(id);
      setDirection(id === "name" ? "asc" : "desc");
    }
  }

  function exportTable() {
    downloadCsv(`${table.id}.csv`, [
      ["College", ...columns.map((column) => column.label), "Latest change (pp)"],
      ...rows.map((row) => [
        row.name,
        ...row.cells.map((cell) => (cell.pct == null ? "" : cell.pct.toFixed(1))),
        row.changePp == null ? "" : row.changePp.toFixed(1),
      ]),
    ]);
  }

  return (
    <section className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-lg font-semibold text-[var(--color-navy)]">{table.title}</h3>
        <button
          type="button"
          onClick={exportTable}
          className="inline-flex h-11 items-center rounded-lg px-3 text-sm font-semibold text-[var(--color-navy)] underline"
        >
          Export CSV
        </button>
      </div>
      <div className="overflow-x-auto rounded-[20px] bg-white" style={{ border: "1px solid var(--color-curie-border)" }}>
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b text-[11px] uppercase tracking-[0.08em] text-[var(--color-curie-muted)]">
              <th className="px-3 py-2 font-bold">
                <button type="button" className="min-h-11 text-left" onClick={() => toggle("name")}>
                  College
                </button>
              </th>
              {columns.map((column) => (
                <th key={column.id} className="px-3 py-2 font-bold">
                  <button type="button" className="min-h-11 text-left" onClick={() => toggle(column.id)}>
                    {column.label}
                  </button>
                </th>
              ))}
              <th className="px-3 py-2 font-bold">
                <button type="button" className="min-h-11 text-left" onClick={() => toggle("change")}>
                  Latest change (pp)
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.slug} className="border-b last:border-0">
                <td className="px-3 py-2">
                  <Link
                    href={`${collegeHrefBase}/${row.slug}`}
                    className="font-semibold text-[var(--color-navy)] underline"
                  >
                    {row.name}
                  </Link>
                </td>
                {row.cells.map((cell, index) => (
                  <td key={columns[index]?.id ?? index} className="px-3 py-2">
                    <MetricCellView cell={cell} />
                  </td>
                ))}
                <td className="px-3 py-2 tabular-nums">{formatChange(row.changePp)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-[var(--color-curie-muted)]">
        {table.definition} pp = percentage points.
      </p>
      {missingNote.length > 0 ? (
        <p className="text-sm text-[var(--color-curie-muted)]">
          Missing recorded attendance — {missingNote.join("; ")}.
        </p>
      ) : null}
    </section>
  );
}

function MetricCellView({ cell }: { cell: MetricCell }) {
  const tone = metricTone(cell.pct);
  return (
    <span
      className="inline-flex min-w-16 justify-center rounded-md px-2 py-1 tabular-nums"
      style={TONE_STYLE[tone]}
    >
      {formatPct(cell.pct)}
    </span>
  );
}

function compareNumber(left: number | null, right: number | null, direction: "asc" | "desc") {
  if (left == null && right == null) return 0;
  if (left == null) return 1;
  if (right == null) return -1;
  return direction === "asc" ? left - right : right - left;
}

export function Inc13WeeklyTables({
  tables,
  collegeHrefBase = "/admin/inc13/college",
}: {
  tables: WeeklyMetricTable[];
  collegeHrefBase?: string;
}) {
  const [windowSize, setWindowSize] = useState("all");

  return (
    <div className="space-y-6">
      <label className="block text-sm font-semibold text-[var(--color-navy)]">
        Weeks
        <select
          value={windowSize}
          onChange={(event) => setWindowSize(event.target.value)}
          className="mt-1 block h-11 w-full rounded-lg border border-[var(--color-curie-border)] bg-white px-2 text-sm font-normal md:max-w-xs"
        >
          {WINDOWS.map((window) => (
            <option key={window.id} value={window.id}>
              {window.label}
            </option>
          ))}
        </select>
      </label>
      {tables.map((table) => (
        <WeeklyTable
          key={table.id}
          table={table}
          windowSize={windowSize}
          collegeHrefBase={collegeHrefBase}
        />
      ))}
    </div>
  );
}

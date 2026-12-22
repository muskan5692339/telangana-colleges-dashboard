"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

export type LeaderboardTableRow = {
  slug: string;
  name: string;
  rank: number;
  previousRank: number | null;
  students: number;
  attendancePoints: number;
  assignmentPoints: number;
  quizPoints: number;
  finalScore: number;
  zeroSessionCount: number;
  weekAttendancePct: number | null;
};

type SortKey = keyof LeaderboardTableRow;

function changeMark(rank: number, previous: number | null) {
  if (previous == null) return "—";
  if (rank < previous) return "↑";
  if (rank > previous) return "↓";
  return "–";
}

export function Inc13LeaderboardTable({ rows }: { rows: LeaderboardTableRow[] }) {
  const [sortKey, setSortKey] = useState<SortKey>("rank");
  const [direction, setDirection] = useState<"asc" | "desc">("asc");

  const sorted = useMemo(() => {
    const copy = [...rows];
    copy.sort((a, b) => {
      const left = a[sortKey];
      const right = b[sortKey];
      if (typeof left === "string" && typeof right === "string") {
        return direction === "asc" ? left.localeCompare(right) : right.localeCompare(left);
      }
      const leftNum = left == null ? Number.POSITIVE_INFINITY : Number(left);
      const rightNum = right == null ? Number.POSITIVE_INFINITY : Number(right);
      return direction === "asc" ? leftNum - rightNum : rightNum - leftNum;
    });
    return copy;
  }, [rows, sortKey, direction]);

  function toggle(key: SortKey) {
    if (sortKey === key) setDirection((value) => (value === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setDirection(key === "name" ? "asc" : "asc");
    }
  }

  const headers: { key: SortKey; label: string }[] = [
    { key: "rank", label: "Rank" },
    { key: "previousRank", label: "Previous rank" },
    { key: "rank", label: "Change" },
    { key: "name", label: "College" },
    { key: "students", label: "Students" },
    { key: "weekAttendancePct", label: "Week attendance" },
    { key: "attendancePoints", label: "Attendance" },
    { key: "assignmentPoints", label: "Assignment" },
    { key: "quizPoints", label: "Quiz" },
    { key: "finalScore", label: "Final" },
    { key: "zeroSessionCount", label: "Zero sessions" },
  ];

  return (
    <div className="overflow-x-auto rounded-[20px] bg-white" style={{ border: "1px solid var(--color-curie-border)" }}>
      <table className="w-full min-w-[920px] text-left text-sm">
        <thead>
          <tr className="border-b text-[11px] uppercase tracking-[0.08em] text-[var(--color-curie-muted)]">
            {headers.map((header, index) => (
              <th key={`${header.label}-${index}`} className="px-3 py-2 font-bold">
                {header.label === "Change" ? (
                  header.label
                ) : (
                  <button type="button" className="min-h-11 text-left" onClick={() => toggle(header.key)}>
                    {header.label}
                  </button>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr key={row.slug} className="border-b last:border-0">
              <td className="px-3 py-2 tabular-nums">{row.rank}</td>
              <td className="px-3 py-2 tabular-nums">{row.previousRank ?? "—"}</td>
              <td className="px-3 py-2">{changeMark(row.rank, row.previousRank)}</td>
              <td className="px-3 py-2">
                <Link
                  href={`/admin/inc13/college/${row.slug}`}
                  className="font-semibold text-[var(--color-navy)] underline"
                >
                  {row.name}
                </Link>
              </td>
              <td className="px-3 py-2 tabular-nums">{row.students}</td>
              <td className="px-3 py-2 tabular-nums">
                {row.weekAttendancePct == null ? "—" : `${row.weekAttendancePct.toFixed(1)}%`}
              </td>
              <td className="px-3 py-2 tabular-nums">{row.attendancePoints.toFixed(2)}</td>
              <td className="px-3 py-2 tabular-nums">{row.assignmentPoints.toFixed(2)}</td>
              <td className="px-3 py-2 tabular-nums">{row.quizPoints.toFixed(2)}</td>
              <td className="px-3 py-2 tabular-nums font-semibold">{row.finalScore.toFixed(2)}</td>
              <td className="px-3 py-2 tabular-nums">{row.zeroSessionCount}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import type { StudentScore } from "@/lib/inc13/types";

type SortKey = "name" | "attendancePct" | "quizScore" | "assignmentPoints" | "totalPoints";

export function Inc13StudentScoreTable({ students }: { students: StudentScore[] }) {
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [direction, setDirection] = useState<"asc" | "desc">("asc");

  const rows = useMemo(() => {
    const copy = [...students];
    copy.sort((a, b) => {
      const left = a[sortKey] ?? -1;
      const right = b[sortKey] ?? -1;
      if (typeof left === "string" && typeof right === "string") {
        return direction === "asc" ? left.localeCompare(right) : right.localeCompare(left);
      }
      const delta = Number(left) - Number(right);
      return direction === "asc" ? delta : -delta;
    });
    return copy;
  }, [students, sortKey, direction]);

  function toggle(key: SortKey) {
    if (sortKey === key) setDirection((value) => (value === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setDirection(key === "name" ? "asc" : "desc");
    }
  }

  const headers: { key: SortKey; label: string }[] = [
    { key: "name", label: "Name" },
    { key: "attendancePct", label: "Attendance %" },
    { key: "quizScore", label: "Quiz" },
    { key: "assignmentPoints", label: "Assignment" },
    { key: "totalPoints", label: "Total" },
  ];

  return (
    <div className="overflow-x-auto rounded-[20px] bg-white" style={{ border: "1px solid var(--color-curie-border)" }}>
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead>
          <tr className="border-b text-[11px] uppercase tracking-[0.08em] text-[var(--color-curie-muted)]">
            {headers.map((header) => (
              <th key={header.key} className="px-3 py-2 font-bold">
                <button type="button" className="min-h-11" onClick={() => toggle(header.key)}>
                  {header.label}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((student) => (
            <tr key={student.email} className="border-b last:border-0">
              <td className="px-3 py-2 font-medium text-[var(--color-navy)]">{student.name}</td>
              <td className="px-3 py-2 tabular-nums">{student.attendancePct.toFixed(1)}%</td>
              <td className="px-3 py-2 tabular-nums">{(student.quizScore ?? 0).toFixed(2)}</td>
              <td className="px-3 py-2 tabular-nums">{student.assignmentPoints.toFixed(2)}</td>
              <td className="px-3 py-2 tabular-nums font-semibold">{student.totalPoints.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

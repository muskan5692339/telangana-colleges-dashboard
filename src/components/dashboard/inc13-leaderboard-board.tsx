"use client";

import { useMemo, useState } from "react";
import { Inc13LeaderboardTable, type LeaderboardTableRow } from "@/components/dashboard/inc13-leaderboard-table";
import { Inc13WeekFilter } from "@/components/dashboard/inc13-week-filter";

export type LeaderboardBoardRow = Omit<LeaderboardTableRow, "weekAttendancePct"> & {
  weekly: { week: string; attendancePct: number }[];
};

export function Inc13LeaderboardBoard({ rows }: { rows: LeaderboardBoardRow[] }) {
  const [weekEnding, setWeekEnding] = useState("all");
  const filtered = useMemo(
    () =>
      rows.map((row) => ({
        ...row,
        weekAttendancePct:
          weekEnding === "all"
            ? null
            : (row.weekly.find((week) => week.week === weekEnding)?.attendancePct ?? null),
      })),
    [rows, weekEnding],
  );

  return (
    <div className="space-y-3">
      <Inc13WeekFilter value={weekEnding} onChange={setWeekEnding} />
      <Inc13LeaderboardTable rows={filtered} />
    </div>
  );
}

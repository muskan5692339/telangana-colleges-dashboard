"use client";

import { useMemo, useState } from "react";
import { Inc13WeekFilter } from "@/components/dashboard/inc13-week-filter";
import { Inc13WeeklyChart } from "@/components/dashboard/inc13-weekly-chart";
import type { WeeklyCollege } from "@/lib/inc13/types";

function trend(change: number | null) {
  if (change == null) return "—";
  if (change > 0.05) return "↑";
  if (change < -0.05) return "↓";
  return "→";
}

export function Inc13WeeklyPerformance({ weeks }: { weeks: WeeklyCollege[] }) {
  const [weekEnding, setWeekEnding] = useState("all");
  const visible = useMemo(
    () => (weekEnding === "all" ? weeks : weeks.filter((week) => week.week === weekEnding)),
    [weekEnding, weeks],
  );

  return (
    <div
      className="rounded-[20px] bg-white p-4"
      style={{ border: "1px solid var(--color-curie-border)", boxShadow: "var(--shadow-card)" }}
    >
      <h4 className="font-display text-lg font-semibold text-[var(--color-navy)]">Weekly performance</h4>
      <div className="mt-3">
        <Inc13WeekFilter value={weekEnding} onChange={setWeekEnding} />
      </div>
      <Inc13WeeklyChart weeks={visible} />
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead>
            <tr className="border-b text-[11px] uppercase tracking-[0.08em] text-[var(--color-curie-muted)]">
              <th className="px-2 py-2">Week</th>
              <th className="px-2 py-2">Attendance %</th>
              <th className="px-2 py-2">Sessions</th>
              <th className="px-2 py-2">Change</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((week) => (
              <tr key={week.week} className="border-b last:border-0">
                <td className="px-2 py-2 font-medium text-[var(--color-navy)]">{week.label}</td>
                <td className="px-2 py-2 tabular-nums">{week.attendancePct.toFixed(1)}%</td>
                <td className="px-2 py-2 tabular-nums">{week.sessions}</td>
                <td className="px-2 py-2 tabular-nums">
                  {week.changePp == null ? "—" : `${trend(week.changePp)} ${week.changePp.toFixed(1)} pp`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {visible
        .filter((week) => week.zeroSessions > 0)
        .map((week) => (
          <p key={week.week} className="mt-2 text-sm text-[var(--color-curie-muted)]">
            No attendance recorded for this college in {week.zeroSessions} session(s) this week – may
            not have been held or uploaded.
          </p>
        ))}
    </div>
  );
}

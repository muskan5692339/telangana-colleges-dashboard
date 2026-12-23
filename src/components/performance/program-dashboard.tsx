"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ATTENTION_FINAL_SCORE, type ProgramPerformance } from "@/lib/performance-view";

export function ProgramDashboard({
  program,
  collegeHrefBase,
}: {
  program: ProgramPerformance;
  collegeHrefBase: string;
}) {
  const [week, setWeek] = useState("all");
  const colleges = useMemo(() => {
    if (week === "all" || !program.weekly) return program.colleges;
    const selected = program.weekly.find((item) => item.week === week);
    if (!selected) return program.colleges;
    return program.colleges.map((college) => ({
      ...college,
      attendancePct: selected.colleges[college.slug] ?? college.attendancePct,
    }));
  }, [program, week]);

  const avgAttendance =
    week === "all"
      ? program.avgAttendance
      : colleges.reduce((sum, college) => sum + college.attendancePct, 0) / Math.max(colleges.length, 1);
  const top3 = program.colleges.slice(0, 3);
  const top15 = program.colleges.slice(0, 15);
  const maxScore = Math.max(...top15.map((college) => college.finalScore), 1);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[var(--color-navy)] md:text-3xl">
          College-level Dashboard
        </h2>
        <p className="mt-1 text-sm text-[var(--color-curie-muted)]">
          {program.cohortLabel} · {program.sourceLabel}
        </p>
      </div>

      {program.weekly && program.weekly.length > 0 ? (
        <label className="block max-w-md text-sm font-semibold text-[var(--color-navy)]">
          Week
          <select
            value={week}
            onChange={(event) => setWeek(event.target.value)}
            className="mt-1 block h-11 w-full rounded-lg border border-[var(--color-curie-border)] bg-white px-2 text-sm font-normal"
          >
            <option value="all">All weeks</option>
            {program.weekly.map((item) => (
              <option key={item.week} value={item.week}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Total Students" value={String(program.totalStudents)} />
        <Kpi label="Total Colleges" value={String(program.totalColleges)} />
        <Kpi label="Avg Attendance" value={`${avgAttendance.toFixed(1)}%`} />
        <Kpi label="Avg Submissions per Student" value={program.avgSubmissions.toFixed(1)} />
      </div>

      <section className="space-y-3">
        <h3 className="font-display text-lg font-semibold text-[var(--color-navy)]">Top 3 Colleges</h3>
        <div className="grid gap-3 md:grid-cols-3">
          {top3.map((college, index) => (
            <Link
              key={college.slug}
              href={`${collegeHrefBase}/${college.slug}`}
              className={`rounded-[20px] bg-white p-4 text-center ${index === 0 ? "md:order-2 md:min-h-[160px]" : "md:mt-6"} ${index === 1 ? "md:order-1" : ""} ${index === 2 ? "md:order-3" : ""}`}
              style={{ border: "1px solid var(--color-curie-border)", boxShadow: "var(--shadow-card)" }}
            >
              <p className="text-sm font-semibold text-[var(--color-curie-muted)]">
                {index === 0 ? "1st Place" : index === 1 ? "2nd Place" : "3rd Place"}
              </p>
              <p className="mt-2 font-display text-lg font-semibold text-[var(--color-navy)]">{college.name}</p>
              <p className="mt-3 font-display text-3xl font-bold tabular-nums text-[var(--color-navy)]">
                {college.finalScore.toFixed(1)}
              </p>
              <p className="text-xs text-[var(--color-curie-muted)]">Average Score</p>
            </Link>
          ))}
        </div>
      </section>

      <section
        className="rounded-[20px] bg-white p-4"
        style={{ border: "1px solid var(--color-curie-border)", boxShadow: "var(--shadow-card)" }}
      >
        <h3 className="font-display text-lg font-semibold text-[var(--color-navy)]">Top 15 Colleges Performance</h3>
        <p className="text-sm text-[var(--color-curie-muted)]">Ranked by Average Final Score</p>
        <ul className="mt-4 space-y-2">
          {top15.map((college) => (
            <li key={college.slug} className="grid grid-cols-[minmax(0,11rem)_1fr_3rem] items-center gap-2 text-sm">
              <Link href={`${collegeHrefBase}/${college.slug}`} className="truncate text-[var(--color-navy)]">
                {college.name}
              </Link>
              <span className="h-3 overflow-hidden rounded-full bg-[var(--color-cream)]">
                <span
                  className="block h-full rounded-full bg-[var(--color-curie-yellow)]"
                  style={{ width: `${(college.finalScore / maxScore) * 100}%` }}
                />
              </span>
              <span className="text-right tabular-nums text-[var(--color-navy)]">{college.finalScore.toFixed(1)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section
        className="overflow-x-auto rounded-[20px] bg-white"
        style={{ border: "1px solid var(--color-curie-border)", boxShadow: "var(--shadow-card)" }}
      >
        <h3 className="px-4 pt-4 font-display text-lg font-semibold text-[var(--color-navy)]">
          College Leaderboard · Top 15
        </h3>
        <table className="mt-2 w-full min-w-[640px] text-left text-sm">
          <thead className="text-[var(--color-curie-muted)]">
            <tr>
              <th className="px-4 py-2 font-semibold">Rank</th>
              <th className="px-4 py-2 font-semibold">College Name</th>
              <th className="px-4 py-2 font-semibold">Students</th>
              <th className="px-4 py-2 font-semibold">Avg Attendance %</th>
              <th className="px-4 py-2 font-semibold">Avg Final Score</th>
            </tr>
          </thead>
          <tbody>
            {colleges.slice(0, 15).map((college) => (
              <tr key={college.slug} className="border-t border-[var(--color-curie-border)]">
                <td className="px-4 py-2 tabular-nums">{college.rank}</td>
                <td className="px-4 py-2">
                  <Link href={`${collegeHrefBase}/${college.slug}`} className="font-medium text-[var(--color-navy)]">
                    {college.name}
                  </Link>
                </td>
                <td className="px-4 py-2 tabular-nums">{college.students}</td>
                <td className="px-4 py-2 tabular-nums">{college.attendancePct.toFixed(1)}%</td>
                <td className="px-4 py-2 tabular-nums">{college.finalScore.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {program.attention.length > 0 ? (
        <section className="rounded-[16px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <p className="font-semibold">Colleges Needing Attention</p>
          <p className="mt-1">
            {program.attention.length} college(s) have an average final score below {ATTENTION_FINAL_SCORE}%:{" "}
            {program.attention.map((college) => college.name).join(", ")}.
          </p>
        </section>
      ) : null}
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div
      className="rounded-[20px] bg-white px-4 py-4"
      style={{ border: "1px solid var(--color-curie-border)", boxShadow: "var(--shadow-card)" }}
    >
      <p className="font-display text-3xl font-bold tabular-nums text-[var(--color-navy)]">{value}</p>
      <p className="mt-1 text-sm text-[var(--color-curie-muted)]">{label}</p>
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { PerformanceCollegeRow, PerformanceStudentRow } from "@/lib/performance-view";

export function CollegePerformance({
  colleges,
  selectedSlug,
  students,
  collegeHrefBase,
}: {
  colleges: PerformanceCollegeRow[];
  selectedSlug?: string;
  students: PerformanceStudentRow[];
  collegeHrefBase: string;
}) {
  const router = useRouter();
  const selected = colleges.find((college) => college.slug === selectedSlug) ?? null;
  const [query, setQuery] = useState("");
  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return students;
    return students.filter(
      (student) =>
        student.name.toLowerCase().includes(needle) || student.studentId.toLowerCase().includes(needle),
    );
  }, [query, students]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[var(--color-navy)] md:text-3xl">
          Student-level Dashboards
        </h2>
        <p className="mt-1 text-sm text-[var(--color-curie-muted)]">
          Select a college to see student-wise attendance, quiz, assignment, and final score.
        </p>
      </div>

      <label
        className="block rounded-[20px] bg-white p-4 text-sm font-semibold text-[var(--color-navy)]"
        style={{ border: "1px solid var(--color-curie-border)", boxShadow: "var(--shadow-card)" }}
      >
        Select College
        <select
          value={selectedSlug ?? ""}
          onChange={(event) => {
            const slug = event.target.value;
            router.push(slug ? `${collegeHrefBase}/${slug}` : collegeHrefBase);
          }}
          className="mt-2 block h-11 w-full rounded-lg border border-[var(--color-curie-border)] bg-white px-2 text-sm font-normal"
        >
          <option value="">Choose a college...</option>
          {colleges.map((college) => (
            <option key={college.slug} value={college.slug}>
              {college.name}
            </option>
          ))}
        </select>
      </label>

      {selected ? (
        <>
          <h3 className="font-display text-2xl font-semibold text-[var(--color-navy)]">{selected.name}</h3>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi label="Total Students" value={String(selected.students)} />
            <Kpi label="Avg Attendance" value={`${selected.attendancePct.toFixed(1)}%`} />
            <Kpi label="Avg Submissions" value={selected.submissionsPerStudent.toFixed(1)} />
            <Kpi label="Avg Final Score" value={selected.finalScore.toFixed(1)} />
          </div>

          <section
            className="overflow-x-auto rounded-[20px] bg-white"
            style={{ border: "1px solid var(--color-curie-border)", boxShadow: "var(--shadow-card)" }}
          >
            <div className="flex flex-col gap-3 px-4 pt-4 md:flex-row md:items-end md:justify-between">
              <div>
                <h4 className="font-display text-lg font-semibold text-[var(--color-navy)]">Student Performance</h4>
                <p className="text-sm text-[var(--color-curie-muted)]">Showing {rows.length} students</p>
              </div>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search student"
                className="h-10 rounded-lg border border-[var(--color-curie-border)] px-3 text-sm"
              />
            </div>
            <table className="mt-3 w-full min-w-[980px] text-left text-sm">
              <thead className="text-[var(--color-curie-muted)]">
                <tr>
                  <th className="px-3 py-2 font-semibold">Student ID</th>
                  <th className="px-3 py-2 font-semibold">Name</th>
                  <th className="px-3 py-2 font-semibold">Role</th>
                  <th className="px-3 py-2 font-semibold">Subject Areas</th>
                  <th className="px-3 py-2 font-semibold">Sessions</th>
                  <th className="px-3 py-2 font-semibold">Attendance %</th>
                  <th className="px-3 py-2 font-semibold">Quiz Score %</th>
                  <th className="px-3 py-2 font-semibold">Assignment %</th>
                  <th className="px-3 py-2 font-semibold">Submitted</th>
                  <th className="px-3 py-2 font-semibold">Final Score</th>
                  <th className="px-3 py-2 font-semibold">Assignment Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((student) => (
                  <tr key={`${student.studentId}-${student.name}`} className="border-t border-[var(--color-curie-border)]">
                    <td className="px-3 py-2 tabular-nums">{student.studentId}</td>
                    <td className="px-3 py-2 font-medium text-[var(--color-navy)]">{student.name}</td>
                    <td className="px-3 py-2">{student.role}</td>
                    <td className="px-3 py-2">{student.subjectArea}</td>
                    <td className="px-3 py-2 tabular-nums">{student.sessions ?? "—"}</td>
                    <td className="px-3 py-2 tabular-nums">{format(student.attendancePct, "%")}</td>
                    <td className="px-3 py-2 tabular-nums">{format(student.quizPct, "%")}</td>
                    <td className="px-3 py-2 tabular-nums">{format(student.assignmentPct, "%")}</td>
                    <td className="px-3 py-2 tabular-nums">{student.submitted}</td>
                    <td className="px-3 py-2 tabular-nums">{format(student.finalScore)}</td>
                    <td className="px-3 py-2">{student.assignmentStatus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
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

function format(value: number | null, suffix = "") {
  if (value == null) return "—";
  return `${value.toFixed(1)}${suffix}`;
}

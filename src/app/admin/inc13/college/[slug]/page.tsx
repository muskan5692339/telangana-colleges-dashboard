import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { Trail } from "@/components/dashboard/trail";
import { Inc13PerformanceSection } from "@/components/dashboard/inc13-performance-section";
import { Inc13SourceLine } from "@/components/dashboard/inc13-source-line";
import { Inc13WeeklyTables } from "@/components/dashboard/inc13-weekly-tables";
import { inc13CollegeDirectory } from "@/lib/inc13/colleges";
import { readInc13PerformanceView } from "@/lib/inc13/read-performance";
import { readInc13WeeklyTables } from "@/lib/inc13/read-weekly";
import { studentsBelowHalf } from "@/lib/inc13/scoring";

export const dynamic = "force-dynamic";

export default async function Inc13CollegePerformancePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const collegeRef = inc13CollegeDirectory().find((college) => college.slug === slug);
  if (!collegeRef) notFound();
  const [view, weekly] = await Promise.all([readInc13PerformanceView(), readInc13WeeklyTables()]);
  const collegeWeekly = weekly
    .map((table) => ({
      ...table,
      rows: table.rows.filter((row) => row.slug === slug),
    }))
    .filter((table) => table.rows.length > 0);
  const college = view?.colleges.find((item) => item.slug === slug);
  const students = view?.students.filter((student) => student.collegeSlug === slug) ?? [];
  const below = view ? studentsBelowHalf(view.students, slug) : [];

  return (
    <AppShell title={collegeRef.name} subtitle="Inc 13 college performance">
      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 md:px-8 md:py-8">
        <Trail
          items={[
            { label: "Inc 13 leaderboard", href: "/admin/inc13/leaderboard" },
            { label: collegeRef.name },
          ]}
        />
        {!view || !college ? (
          <p className="text-sm text-[var(--color-navy)]">
            No monitoring workbook has been uploaded yet.
          </p>
        ) : (
          <>
            <Inc13PerformanceSection
              college={college}
              students={students}
              collegeCount={view.colleges.length}
              fileName={view.current.fileName}
              uploadedAt={view.current.uploadedAt}
              reportingWeekEnding={view.current.reportingWeekEnding}
              showStudents
            />
            <section className="space-y-2">
              <h3 className="font-display text-lg font-semibold text-[var(--color-navy)]">
                Students below 50% attendance
              </h3>
              {below.length === 0 ? (
                <p className="text-sm text-[var(--color-curie-muted)]">
                  No student in this college is below 50% attendance.
                </p>
              ) : (
                <ul className="rounded-[20px] bg-white p-4 text-sm" style={{ border: "1px solid var(--color-curie-border)" }}>
                  {below.map((student) => (
                    <li key={student.email} className="flex justify-between gap-3 border-b py-2 last:border-0">
                      <span className="text-[var(--color-navy)]">{student.name}</span>
                      <span className="tabular-nums">{student.attendancePct.toFixed(1)}%</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            {collegeWeekly.some((table) => table.columns.length > 0) ? (
              <section className="space-y-3">
                <h3 className="font-display text-lg font-semibold text-[var(--color-navy)]">
                  Weekly attendance and assignments
                </h3>
                <Inc13WeeklyTables tables={collegeWeekly} />
              </section>
            ) : null}
            <Inc13SourceLine
              fileName={view.current.fileName}
              uploadedAt={view.current.uploadedAt}
              reportingWeekEnding={view.current.reportingWeekEnding}
            />
          </>
        )}
      </div>
    </AppShell>
  );
}

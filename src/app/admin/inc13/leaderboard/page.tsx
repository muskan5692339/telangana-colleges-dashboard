import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Trail } from "@/components/dashboard/trail";
import { Inc13LeaderboardBoard } from "@/components/dashboard/inc13-leaderboard-board";
import { Inc13PerformanceUpload } from "@/components/dashboard/inc13-performance-upload";
import { Inc13SourceLine } from "@/components/dashboard/inc13-source-line";
import { uploadsAreTemporary } from "@/lib/inc13/publish-performance";
import { readInc13PerformanceView } from "@/lib/inc13/read-performance";

export const dynamic = "force-dynamic";

export default async function Inc13LeaderboardPage() {
  const view = await readInc13PerformanceView();

  return (
    <AppShell title="Inc 13 leaderboard" subtitle="College-wise performance">
      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 md:px-8 md:py-8">
        <Trail
          items={[
            { label: "Cohorts", href: "/cohorts" },
            { label: "Upload", href: "/admin" },
            { label: "Inc 13 leaderboard" },
          ]}
        />
        <div>
          <h2 className="font-display text-[22px] font-semibold text-[var(--color-navy)] md:text-3xl">
            College leaderboard
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-[var(--color-curie-muted)]">
            Scores use the Inc 13 monitoring workbook. A new upload saves another dated snapshot and
            leaves earlier ranks in place.
          </p>
          <Link
            href="/admin/inc13/weekly"
            className="mt-2 inline-flex text-sm font-semibold text-[var(--color-navy)] underline"
          >
            Weekly attendance and assignment tables
          </Link>
        </div>
        <Inc13PerformanceUpload temporary={uploadsAreTemporary()} />
        {!view ? (
          <p className="text-sm text-[var(--color-navy)]">
            No monitoring workbook has been uploaded yet. Upload Sheet1 of
            Inc13_Monitoring_Mastersheet.xlsx to score the 56 colleges.
          </p>
        ) : (
          <>
            <Inc13SourceLine
              fileName={view.current.fileName}
              uploadedAt={view.current.uploadedAt}
              reportingWeekEnding={view.current.reportingWeekEnding}
            />
            <Inc13LeaderboardBoard
              rows={view.colleges.map((college) => ({
                slug: college.slug,
                name: college.name,
                rank: college.rank,
                previousRank: view.previousRanks[college.slug] ?? null,
                students: college.students,
                attendancePoints: college.attendancePoints,
                assignmentPoints: college.assignmentPoints,
                quizPoints: college.quizPoints,
                finalScore: college.finalScore,
                zeroSessionCount: college.zeroSessionCount,
                weekly: college.weekly.map((week) => ({
                  week: week.week,
                  attendancePct: week.attendancePct,
                })),
              }))}
            />
            {view.current.quality.unmatchedColleges.length > 0 ? (
              <div className="rounded-[20px] bg-white p-4 text-sm" style={{ border: "1px solid var(--color-curie-border)" }}>
                <p className="font-semibold text-[var(--color-navy)]">College names that did not match</p>
                <ul className="mt-2 list-disc pl-5 text-[var(--color-curie-muted)]">
                  {view.current.quality.unmatchedColleges.map((item) => (
                    <li key={item.collegeName}>
                      {item.collegeName} · {item.studentCount} students
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </>
        )}
      </div>
    </AppShell>
  );
}

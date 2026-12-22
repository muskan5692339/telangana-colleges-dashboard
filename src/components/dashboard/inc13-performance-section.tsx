import { Inc13SourceLine } from "@/components/dashboard/inc13-source-line";
import { Inc13StudentScoreTable } from "@/components/dashboard/inc13-student-score-table";
import { Inc13WeeklyChart } from "@/components/dashboard/inc13-weekly-chart";
import { SHOW_STUDENT_SCORES_PUBLICLY } from "@/lib/inc13/config";
import type { CollegeScore, StudentScore } from "@/lib/inc13/types";

function trend(change: number | null) {
  if (change == null) return "—";
  if (change > 0.05) return "↑";
  if (change < -0.05) return "↓";
  return "→";
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div
      className="rounded-[20px] bg-white px-4 py-3"
      style={{ border: "1px solid var(--color-curie-border)", boxShadow: "var(--shadow-card)" }}
    >
      <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--color-curie-muted)]">
        {label}
      </p>
      <p className="font-display text-2xl font-bold tabular-nums text-[var(--color-navy)]">{value}</p>
    </div>
  );
}

export function Inc13PerformanceSection({
  college,
  students,
  collegeCount,
  fileName,
  uploadedAt,
  reportingWeekEnding,
  showStudents,
}: {
  college: CollegeScore;
  students: StudentScore[];
  collegeCount: number;
  fileName: string;
  uploadedAt: string;
  reportingWeekEnding?: string;
  showStudents: boolean;
}) {
  return (
    <section className="space-y-4">
      <div>
        <h3 className="font-display text-xl font-semibold text-[var(--color-navy)]">Performance</h3>
        <Inc13SourceLine
          fileName={fileName}
          uploadedAt={uploadedAt}
          reportingWeekEnding={reportingWeekEnding}
        />
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <Kpi label="Students" value={String(college.students)} />
        <Kpi label="Avg attendance" value={`${college.attendancePct.toFixed(1)}%`} />
        <Kpi label="Avg quiz /10" value={college.quizScore.toFixed(2)} />
        <Kpi label="Assignments submitted" value={String(college.assignmentsSubmitted)} />
        <Kpi label="Final score" value={college.finalScore.toFixed(2)} />
        <Kpi label="Current rank" value={`${college.rank} of ${collegeCount}`} />
      </div>
      <div
        className="rounded-[20px] bg-white p-4"
        style={{ border: "1px solid var(--color-curie-border)", boxShadow: "var(--shadow-card)" }}
      >
        <h4 className="font-display text-lg font-semibold text-[var(--color-navy)]">Weekly performance</h4>
        <Inc13WeeklyChart weeks={college.weekly} />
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
              {college.weekly.map((week) => (
                <tr key={week.week} className="border-b last:border-0">
                  <td className="px-2 py-2 font-medium text-[var(--color-navy)]">
                    Week {week.week.replace("WK", "")}
                  </td>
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
        {college.weekly
          .filter((week) => week.zeroSessions > 0)
          .map((week) => (
            <p key={week.week} className="mt-2 text-sm text-[var(--color-curie-muted)]">
              No attendance recorded for this college in {week.zeroSessions} session(s) this week – may
              not have been held or uploaded.
            </p>
          ))}
      </div>
      {showStudents ? (
        <div className="space-y-2">
          <h4 className="font-display text-lg font-semibold text-[var(--color-navy)]">Student scores</h4>
          <Inc13StudentScoreTable students={students} />
        </div>
      ) : null}
    </section>
  );
}

export function publicStudentScoresVisible() {
  return SHOW_STUDENT_SCORES_PUBLICLY;
}

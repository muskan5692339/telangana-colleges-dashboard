import { Inc13SourceLine } from "@/components/dashboard/inc13-source-line";
import { Inc13StudentScoreTable } from "@/components/dashboard/inc13-student-score-table";
import { Inc13WeeklyPerformance } from "@/components/dashboard/inc13-weekly-performance";
import { SHOW_STUDENT_SCORES_PUBLICLY } from "@/lib/inc13/config";
import type { CollegeScore, StudentScore } from "@/lib/inc13/types";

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
      <Inc13WeeklyPerformance weeks={college.weekly} />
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

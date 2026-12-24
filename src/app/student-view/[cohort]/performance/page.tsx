import { notFound } from "next/navigation";
import { StudentShell } from "@/components/dashboard/student-shell";
import { PerformanceEmpty } from "@/components/performance/performance-empty";
import { Inc13WeeklySection } from "@/components/dashboard/inc13-weekly-section";
import { ProgramDashboard } from "@/components/performance/program-dashboard";
import { getLiveCohortBySlug } from "@/lib/live-cohorts";
import { isStudentViewCohort } from "@/lib/cohort-data";
import { loadProgramPerformance } from "@/lib/load-performance";
import { STUDENT_VIEW_BASE } from "@/lib/public-path";

export const dynamic = "force-dynamic";

export default async function StudentProgramDashboardPage({
  params,
}: {
  params: Promise<{ cohort: string }>;
}) {
  const { cohort: cohortSlug } = await params;
  const cohort = await getLiveCohortBySlug(cohortSlug);
  if (!cohort || !isStudentViewCohort(cohort.slug)) notFound();
  const program = await loadProgramPerformance(cohort);

  return (
    <StudentShell
      title="College-level Dashboard"
      subtitle={cohort.label}
      backHref={`${STUDENT_VIEW_BASE}/${cohort.slug}`}
      backLabel="Back to dashboard"
    >
      {program ? (
        <div className="space-y-6">
          <ProgramDashboard
            program={program}
            collegeHrefBase={`${STUDENT_VIEW_BASE}/${cohort.slug}/performance/colleges`}
          />
          {cohort.id === "inc13" ? (
            <Inc13WeeklySection
              collegeHrefBase={`${STUDENT_VIEW_BASE}/${cohort.slug}/performance/colleges`}
            />
          ) : null}
        </div>
      ) : (
        <PerformanceEmpty enrollmentHref={`${STUDENT_VIEW_BASE}/${cohort.slug}/enrollment`} />
      )}
    </StudentShell>
  );
}

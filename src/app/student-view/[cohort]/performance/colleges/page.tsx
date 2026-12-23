import { notFound } from "next/navigation";
import { StudentShell } from "@/components/dashboard/student-shell";
import { CollegePerformance } from "@/components/performance/college-performance";
import { PerformanceEmpty } from "@/components/performance/performance-empty";
import { getLiveCohortBySlug } from "@/lib/live-cohorts";
import { isStudentViewCohort } from "@/lib/cohort-data";
import { loadProgramPerformance } from "@/lib/load-performance";
import { STUDENT_VIEW_BASE } from "@/lib/public-path";

export const dynamic = "force-dynamic";

export default async function StudentCollegePerformanceIndexPage({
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
      title="Student-level Dashboards"
      subtitle={cohort.label}
      backHref={`${STUDENT_VIEW_BASE}/${cohort.slug}`}
      backLabel="Back to dashboard"
    >
      {program ? (
        <CollegePerformance
          colleges={program.colleges}
          students={[]}
          collegeHrefBase={`${STUDENT_VIEW_BASE}/${cohort.slug}/performance/colleges`}
        />
      ) : (
        <PerformanceEmpty enrollmentHref={`${STUDENT_VIEW_BASE}/${cohort.slug}/enrollment`} />
      )}
    </StudentShell>
  );
}

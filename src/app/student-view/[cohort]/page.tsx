import { notFound } from "next/navigation";
import { StudentShell } from "@/components/dashboard/student-shell";
import { AssignmentStatusButton } from "@/components/dashboard/assignment-status-button";
import { CollegePicker } from "@/components/dashboard/college-picker";
import { PerformanceHub } from "@/components/performance/performance-hub";
import { getLiveCohortBySlug } from "@/lib/live-cohorts";
import { collegesForCohort, isStudentViewCohort } from "@/lib/cohort-data";
import { loadProgramPerformance } from "@/lib/load-performance";
import { STUDENT_VIEW_BASE } from "@/lib/public-path";

export const dynamic = "force-dynamic";

export default async function StudentCohortPage({
  params,
}: {
  params: Promise<{ cohort: string }>;
}) {
  const { cohort: cohortSlug } = await params;
  const cohort = await getLiveCohortBySlug(cohortSlug);
  if (!cohort || !isStudentViewCohort(cohort.slug)) notFound();

  if (cohort.kind === "enrollment") {
    const program = await loadProgramPerformance(cohort);
    return (
      <StudentShell
        title={cohort.label}
        subtitle="Enrollment first. Performance opens after the program starts."
        backHref={STUDENT_VIEW_BASE}
        backLabel="Back to student view"
      >
        <PerformanceHub
          cohortLabel={cohort.label}
          enrollmentHref={`${STUDENT_VIEW_BASE}/${cohort.slug}/enrollment`}
          programHref={`${STUDENT_VIEW_BASE}/${cohort.slug}/performance`}
          collegeHref={`${STUDENT_VIEW_BASE}/${cohort.slug}/performance/colleges`}
          performanceReady={Boolean(program)}
        />
      </StudentShell>
    );
  }

  const colleges = collegesForCohort(cohort);

  return (
    <StudentShell
      title={cohort.label}
      subtitle="No login. Select your college for the student monitoring sheet."
      backHref={STUDENT_VIEW_BASE}
      backLabel="Back to student view"
    >
      <div className="flex justify-end">
        <AssignmentStatusButton label={cohort.label} students={cohort.students} />
      </div>
      <CollegePicker
        colleges={colleges}
        cohortSlug={cohort.slug}
        kind={cohort.kind}
        hrefBase={STUDENT_VIEW_BASE}
      />
    </StudentShell>
  );
}

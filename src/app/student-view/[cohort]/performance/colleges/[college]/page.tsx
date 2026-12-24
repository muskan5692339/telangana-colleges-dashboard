import { notFound } from "next/navigation";
import { StudentShell } from "@/components/dashboard/student-shell";
import { Inc13WeeklySection } from "@/components/dashboard/inc13-weekly-section";
import { CollegePerformance } from "@/components/performance/college-performance";
import { PerformanceEmpty } from "@/components/performance/performance-empty";
import { collegeStudents } from "@/lib/performance-view";
import { getLiveCohortBySlug } from "@/lib/live-cohorts";
import { isStudentViewCohort } from "@/lib/cohort-data";
import { loadProgramPerformance } from "@/lib/load-performance";
import { STUDENT_VIEW_BASE } from "@/lib/public-path";

export const dynamic = "force-dynamic";

export default async function StudentCollegePerformancePage({
  params,
}: {
  params: Promise<{ cohort: string; college: string }>;
}) {
  const { cohort: cohortSlug, college: collegeSlug } = await params;
  const cohort = await getLiveCohortBySlug(cohortSlug);
  if (!cohort || !isStudentViewCohort(cohort.slug)) notFound();
  const program = await loadProgramPerformance(cohort);
  if (program && !program.colleges.some((college) => college.slug === collegeSlug)) notFound();
  const selectedName = program?.colleges.find((college) => college.slug === collegeSlug)?.name;

  return (
    <StudentShell
      title={selectedName ?? "Student-level Dashboards"}
      subtitle={cohort.label}
      backHref={`${STUDENT_VIEW_BASE}/${cohort.slug}/performance/colleges`}
      backLabel="Back to colleges"
    >
      {program ? (
        <div className="space-y-6">
          <CollegePerformance
            colleges={program.colleges}
            selectedSlug={collegeSlug}
            students={collegeStudents(program, collegeSlug)}
            collegeHrefBase={`${STUDENT_VIEW_BASE}/${cohort.slug}/performance/colleges`}
          />
          {cohort.id === "inc13" ? (
            <Inc13WeeklySection
              collegeSlug={collegeSlug}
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

import { notFound } from "next/navigation";
import { StudentShell } from "@/components/dashboard/student-shell";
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
        <CollegePerformance
          colleges={program.colleges}
          selectedSlug={collegeSlug}
          students={collegeStudents(program, collegeSlug)}
          collegeHrefBase={`${STUDENT_VIEW_BASE}/${cohort.slug}/performance/colleges`}
        />
      ) : (
        <PerformanceEmpty enrollmentHref={`${STUDENT_VIEW_BASE}/${cohort.slug}/enrollment`} />
      )}
    </StudentShell>
  );
}

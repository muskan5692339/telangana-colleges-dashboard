import { notFound } from "next/navigation";
import { StudentShell } from "@/components/dashboard/student-shell";
import { CollegePicker } from "@/components/dashboard/college-picker";
import { getLiveCohortBySlug } from "@/lib/live-cohorts";
import { collegesForCohort, isStudentViewCohort } from "@/lib/cohort-data";
import { STUDENT_VIEW_BASE } from "@/lib/public-path";

export const dynamic = "force-dynamic";

export default async function StudentEnrollmentPage({
  params,
}: {
  params: Promise<{ cohort: string }>;
}) {
  const { cohort: cohortSlug } = await params;
  const cohort = await getLiveCohortBySlug(cohortSlug);
  if (!cohort || !isStudentViewCohort(cohort.slug)) notFound();

  return (
    <StudentShell
      title="Student Enrollment"
      subtitle="No login. Select your college for name, dummy email, and password (VS@123)."
      backHref={`${STUDENT_VIEW_BASE}/${cohort.slug}`}
      backLabel="Back to dashboard"
    >
      <CollegePicker
        colleges={collegesForCohort(cohort)}
        cohortSlug={cohort.slug}
        kind="enrollment"
        hrefBase={STUDENT_VIEW_BASE}
        collegeHrefBase={`${STUDENT_VIEW_BASE}/${cohort.slug}`}
      />
    </StudentShell>
  );
}

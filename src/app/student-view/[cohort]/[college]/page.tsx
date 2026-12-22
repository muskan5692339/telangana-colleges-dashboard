import { notFound } from "next/navigation";
import { StudentCollegeScreen } from "@/components/dashboard/student-college-screen";
import { getLiveCohortBySlug } from "@/lib/live-cohorts";
import { getCollege, isStudentViewCohort } from "@/lib/cohort-data";
import { SHOW_STUDENT_SCORES_PUBLICLY } from "@/lib/inc13/config";
import { readInc13PerformanceView } from "@/lib/inc13/read-performance";

export const dynamic = "force-dynamic";

export default async function StudentCollegePage({
  params,
}: {
  params: Promise<{ cohort: string; college: string }>;
}) {
  const { cohort: cohortSlug, college: collegeSlug } = await params;
  const cohort = await getLiveCohortBySlug(cohortSlug);
  if (!cohort || !isStudentViewCohort(cohort.slug)) notFound();
  if (!getCollege(cohort, collegeSlug)) notFound();

  const performance =
    cohort.id === "inc13" ? await readInc13PerformanceView() : null;
  const collegeScore = performance?.colleges.find((college) => college.slug === collegeSlug) ?? null;

  return (
    <StudentCollegeScreen
      cohort={cohort}
      collegeSlug={collegeSlug}
      performance={
        performance && collegeScore
          ? {
              college: collegeScore,
              students: performance.students.filter((student) => student.collegeSlug === collegeSlug),
              collegeCount: performance.colleges.length,
              fileName: performance.current.fileName,
              uploadedAt: performance.current.uploadedAt,
              reportingWeekEnding: performance.current.reportingWeekEnding,
              showStudents: SHOW_STUDENT_SCORES_PUBLICLY,
            }
          : null
      }
    />
  );
}

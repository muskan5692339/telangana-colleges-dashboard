import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { Trail } from "@/components/dashboard/trail";
import { Inc13WeeklySection } from "@/components/dashboard/inc13-weekly-section";
import { CollegePerformance } from "@/components/performance/college-performance";
import { PerformanceEmpty } from "@/components/performance/performance-empty";
import { collegeStudents } from "@/lib/performance-view";
import { getLiveCohortBySlug } from "@/lib/live-cohorts";
import { loadProgramPerformance } from "@/lib/load-performance";

export const dynamic = "force-dynamic";

export default async function StaffCollegePerformancePage({
  params,
}: {
  params: Promise<{ cohort: string; college: string }>;
}) {
  const { cohort: cohortSlug, college: collegeSlug } = await params;
  const cohort = await getLiveCohortBySlug(cohortSlug);
  if (!cohort) notFound();
  const program = await loadProgramPerformance(cohort);
  const selectedCollege = program?.colleges.find((college) => college.slug === collegeSlug);
  if (program && !selectedCollege) notFound();

  return (
    <AppShell title="Student-level Dashboards" subtitle={cohort.label}>
      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 md:px-8 md:py-8">
        <Trail
          items={[
            { label: "Cohorts", href: "/cohorts" },
            { label: cohort.label, href: `/cohorts/${cohort.slug}` },
            { label: "Student-level Dashboards", href: `/cohorts/${cohort.slug}/performance/colleges` },
            { label: selectedCollege?.name ?? collegeSlug },
          ]}
        />
        {program ? (
          <div className="space-y-6">
            <CollegePerformance
              colleges={program.colleges}
              selectedSlug={collegeSlug}
              students={collegeStudents(program, collegeSlug)}
              collegeHrefBase={`/cohorts/${cohort.slug}/performance/colleges`}
            />
            {cohort.id === "inc13" ? (
              <Inc13WeeklySection
                collegeSlug={collegeSlug}
                collegeHrefBase={`/cohorts/${cohort.slug}/performance/colleges`}
              />
            ) : null}
          </div>
        ) : (
          <PerformanceEmpty
            enrollmentHref={cohort.kind === "enrollment" ? `/cohorts/${cohort.slug}/enrollment` : undefined}
            staffUploadHref="/admin/inc13/leaderboard"
          />
        )}
      </div>
    </AppShell>
  );
}

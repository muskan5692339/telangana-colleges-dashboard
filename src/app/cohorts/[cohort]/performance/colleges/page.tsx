import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { Trail } from "@/components/dashboard/trail";
import { CollegePerformance } from "@/components/performance/college-performance";
import { PerformanceEmpty } from "@/components/performance/performance-empty";
import { getLiveCohortBySlug } from "@/lib/live-cohorts";
import { loadProgramPerformance } from "@/lib/load-performance";

export const dynamic = "force-dynamic";

export default async function StaffCollegePerformanceIndexPage({
  params,
}: {
  params: Promise<{ cohort: string }>;
}) {
  const { cohort: cohortSlug } = await params;
  const cohort = await getLiveCohortBySlug(cohortSlug);
  if (!cohort) notFound();
  const program = await loadProgramPerformance(cohort);

  return (
    <AppShell title="Student-level Dashboards" subtitle={cohort.label}>
      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 md:px-8 md:py-8">
        <Trail
          items={[
            { label: "Cohorts", href: "/cohorts" },
            { label: cohort.label, href: `/cohorts/${cohort.slug}` },
            { label: "Student-level Dashboards" },
          ]}
        />
        {program ? (
          <CollegePerformance
            colleges={program.colleges}
            students={[]}
            collegeHrefBase={`/cohorts/${cohort.slug}/performance/colleges`}
          />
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

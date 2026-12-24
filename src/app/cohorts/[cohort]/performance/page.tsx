import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { Trail } from "@/components/dashboard/trail";
import { PerformanceEmpty } from "@/components/performance/performance-empty";
import { Inc13WeeklySection } from "@/components/dashboard/inc13-weekly-section";
import { ProgramDashboard } from "@/components/performance/program-dashboard";
import { getLiveCohortBySlug } from "@/lib/live-cohorts";
import { loadProgramPerformance } from "@/lib/load-performance";

export const dynamic = "force-dynamic";

export default async function StaffProgramDashboardPage({
  params,
}: {
  params: Promise<{ cohort: string }>;
}) {
  const { cohort: cohortSlug } = await params;
  const cohort = await getLiveCohortBySlug(cohortSlug);
  if (!cohort) notFound();
  const program = await loadProgramPerformance(cohort);

  return (
    <AppShell title="College-level Dashboard" subtitle={cohort.label}>
      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 md:px-8 md:py-8">
        <Trail
          items={[
            { label: "Cohorts", href: "/cohorts" },
            { label: cohort.label, href: `/cohorts/${cohort.slug}` },
            { label: "College-level Dashboard" },
          ]}
        />
        {program ? (
          <div className="space-y-6">
            <ProgramDashboard
              program={program}
              collegeHrefBase={`/cohorts/${cohort.slug}/performance/colleges`}
            />
            {cohort.id === "inc13" ? (
              <Inc13WeeklySection collegeHrefBase={`/cohorts/${cohort.slug}/performance/colleges`} />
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

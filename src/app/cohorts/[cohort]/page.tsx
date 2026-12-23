import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { PerformanceHub } from "@/components/performance/performance-hub";
import { Trail } from "@/components/dashboard/trail";
import { getLiveCohortBySlug } from "@/lib/live-cohorts";
import { loadProgramPerformance } from "@/lib/load-performance";
import { OpenCohortPage } from "./open-cohort";

export const dynamic = "force-dynamic";

export default async function CohortPage({
  params,
  searchParams,
}: {
  params: Promise<{ cohort: string }>;
  searchParams: Promise<{ college?: string }>;
}) {
  const { cohort: cohortSlug } = await params;
  const { college } = await searchParams;
  const cohort = await getLiveCohortBySlug(cohortSlug);
  if (!cohort) notFound();

  if (cohort.kind !== "enrollment") {
    return <OpenCohortPage cohortSlug={cohortSlug} collegeSlug={college} />;
  }

  const program = await loadProgramPerformance(cohort);

  return (
    <AppShell title={cohort.label} subtitle="Enrollment first, then performance">
      <div className="mx-auto w-full max-w-5xl space-y-5 px-4 py-5 md:px-8 md:py-8">
        <Trail items={[{ label: "Cohorts", href: "/cohorts" }, { label: cohort.label }]} />
        <PerformanceHub
          cohortLabel={cohort.label}
          enrollmentHref={`/cohorts/${cohort.slug}/enrollment`}
          programHref={`/cohorts/${cohort.slug}/performance`}
          collegeHref={`/cohorts/${cohort.slug}/performance/colleges`}
          performanceReady={Boolean(program)}
        />
      </div>
    </AppShell>
  );
}

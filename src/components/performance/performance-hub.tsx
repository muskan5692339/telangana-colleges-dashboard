import Link from "next/link";
import { BarChart3, Building2, ClipboardList } from "lucide-react";

export function PerformanceHub({
  cohortLabel,
  enrollmentHref,
  programHref,
  collegeHref,
  performanceReady,
}: {
  cohortLabel: string;
  enrollmentHref?: string;
  programHref: string;
  collegeHref: string;
  performanceReady: boolean;
}) {
  return (
    <div className="space-y-6">
      <div className="text-center">
        <p className="text-sm font-semibold text-[var(--color-navy)]">{cohortLabel}</p>
        <h2 className="mt-1 font-display text-2xl font-semibold text-[var(--color-navy)] md:text-3xl">
          Student Monitoring Dashboard
        </h2>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-[var(--color-curie-muted)]">
          Students are enrolled first. Open enrollment details now. College and student performance
          open after the program starts.
        </p>
      </div>
      <div className="mx-auto grid max-w-4xl gap-4 md:grid-cols-2">
        {enrollmentHref ? (
          <HubCard
            href={enrollmentHref}
            icon={ClipboardList}
            title="Student Enrollment"
            body="See enrolled students, dummy email, and password for each college."
          />
        ) : null}
        <HubCard
          href={programHref}
          icon={BarChart3}
          title="College-level Dashboard"
          body={
            performanceReady
              ? "View college rankings and program-wide analytics."
              : "College rankings appear after the program starts."
          }
        />
        <HubCard
          href={collegeHref}
          icon={Building2}
          title="Student-level Dashboards"
          body={
            performanceReady
              ? "View detailed student performance by college."
              : "Student-wise performance appears after the program starts."
          }
        />
      </div>
    </div>
  );
}

function HubCard({
  href,
  icon: Icon,
  title,
  body,
}: {
  href: string;
  icon: typeof BarChart3;
  title: string;
  body: string;
}) {
  return (
    <Link
      href={href}
      className="flex min-h-[220px] flex-col items-center justify-center rounded-[24px] bg-white px-6 py-8 text-center transition hover:-translate-y-0.5"
      style={{ border: "1px solid var(--color-curie-border)", boxShadow: "var(--shadow-card)" }}
    >
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#f3e7d3] text-[var(--color-navy)]">
        <Icon className="h-7 w-7" />
      </span>
      <span className="mt-5 font-display text-xl font-semibold text-[var(--color-navy)]">{title}</span>
      <span className="mt-2 max-w-xs text-sm text-[var(--color-curie-muted)]">{body}</span>
    </Link>
  );
}

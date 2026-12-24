import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Trail } from "@/components/dashboard/trail";
import { Inc13WeeklyTables } from "@/components/dashboard/inc13-weekly-tables";
import { readInc13WeeklyTables } from "@/lib/inc13/read-weekly";

export const dynamic = "force-dynamic";

export default async function Inc13WeeklyPage() {
  const tables = await readInc13WeeklyTables();
  const hasColumns = tables.some((table) => table.columns.length > 0);

  return (
    <AppShell title="Inc 13 weekly" subtitle="Attendance and assignments by college">
      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 md:px-8 md:py-8">
        <Trail
          items={[
            { label: "Inc 13 leaderboard", href: "/admin/inc13/leaderboard" },
            { label: "Weekly tables" },
          ]}
        />
        <div>
          <h2 className="font-display text-[22px] font-semibold text-[var(--color-navy)] md:text-3xl">
            Weekly college tables
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-[var(--color-curie-muted)]">
            Each upload adds a reporting week. Attendance uses the latest snapshot, which already
            contains every programme week. Submission and acceptance use the snapshot for that
            reporting week.
          </p>
          <Link
            href="/admin/inc13/leaderboard"
            className="mt-2 inline-flex text-sm font-semibold text-[var(--color-navy)] underline"
          >
            Back to the leaderboard
          </Link>
        </div>
        {hasColumns ? (
          <Inc13WeeklyTables tables={tables} />
        ) : (
          <p className="text-sm text-[var(--color-navy)]">
            No monitoring snapshot has been saved yet. Upload a workbook from the leaderboard to
            append the first reporting week.
          </p>
        )}
      </div>
    </AppShell>
  );
}

import { Inc13WeeklyTables } from "@/components/dashboard/inc13-weekly-tables";
import { readInc13WeeklyTables } from "@/lib/inc13/read-weekly";

export async function Inc13WeeklySection({
  collegeSlug,
  collegeHrefBase,
}: {
  collegeSlug?: string;
  collegeHrefBase: string;
}) {
  const tables = await readInc13WeeklyTables();
  const visible = collegeSlug
    ? tables.map((table) => ({
        ...table,
        rows: table.rows.filter((row) => row.slug === collegeSlug),
      }))
    : tables;
  if (!visible.some((table) => table.columns.length > 0 && table.rows.length > 0)) return null;

  return (
    <section className="space-y-3">
      <h3 className="font-display text-lg font-semibold text-[var(--color-navy)]">
        Weekly attendance and assignments
      </h3>
      <Inc13WeeklyTables tables={visible} collegeHrefBase={collegeHrefBase} />
    </section>
  );
}

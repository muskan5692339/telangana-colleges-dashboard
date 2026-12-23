import Link from "next/link";

export function PerformanceEmpty({
  enrollmentHref,
  staffUploadHref,
}: {
  enrollmentHref?: string;
  staffUploadHref?: string;
}) {
  return (
    <div
      className="rounded-[20px] bg-white p-5 text-sm text-[var(--color-navy)]"
      style={{ border: "1px solid var(--color-curie-border)", boxShadow: "var(--shadow-card)" }}
    >
      <p className="font-display text-lg font-semibold">Program performance is not open yet</p>
      <p className="mt-2 text-[var(--color-curie-muted)]">
        Enrollment comes first. College rankings and student-wise performance appear after the program
        starts and the monitoring workbook is uploaded.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        {enrollmentHref ? (
          <Link href={enrollmentHref} className="font-semibold text-[var(--color-navy)] underline">
            Open student enrollment
          </Link>
        ) : null}
        {staffUploadHref ? (
          <Link href={staffUploadHref} className="font-semibold text-[var(--color-navy)] underline">
            Upload monitoring workbook
          </Link>
        ) : null}
      </div>
    </div>
  );
}

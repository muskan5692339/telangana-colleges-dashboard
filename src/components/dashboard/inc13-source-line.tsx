export function formatInc13UploadedAt(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function Inc13SourceLine({
  fileName,
  uploadedAt,
  reportingWeekEnding,
}: {
  fileName: string;
  uploadedAt: string;
  reportingWeekEnding?: string;
}) {
  return (
    <p className="text-sm text-[var(--color-curie-muted)]">
      Source: {fileName}, uploaded {formatInc13UploadedAt(uploadedAt)} IST
      {reportingWeekEnding ? ` · reporting week ending ${reportingWeekEnding}` : ""}
    </p>
  );
}

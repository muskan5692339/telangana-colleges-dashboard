import { formatWeekEnding } from "@/lib/inc13/calendar";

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
      {reportingWeekEnding
        ? `${formatWeekEnding(reportingWeekEnding)}, uploaded ${formatInc13UploadedAt(uploadedAt)}`
        : `Uploaded ${formatInc13UploadedAt(uploadedAt)}`}
      {fileName ? ` · ${fileName}` : ""}
    </p>
  );
}

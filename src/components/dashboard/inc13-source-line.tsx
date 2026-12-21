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
}: {
  fileName: string;
  uploadedAt: string;
}) {
  return (
    <p className="text-sm text-[var(--color-curie-muted)]">
      Source: {fileName}, uploaded {formatInc13UploadedAt(uploadedAt)} IST
    </p>
  );
}

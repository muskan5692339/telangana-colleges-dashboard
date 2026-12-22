"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PublishResult } from "@/lib/github-publish";
import { Inc13WeekEndingSelect } from "@/components/dashboard/inc13-week-ending-select";
import type { Batch } from "@/lib/types";

export function SourceUploadForm({
  batch,
  lastFile,
  temporary = false,
}: {
  batch: Batch;
  lastFile?: string | null;
  temporary?: boolean;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [weekEnding, setWeekEnding] = useState("");
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState<{ message: string; commitUrl?: string } | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!file) {
      toast.error("Choose an Excel file first.");
      return;
    }
    if (batch.id === "inc13" && file.name.toLowerCase().includes("monitoring") && !weekEnding) {
      toast.error("Choose the reporting week ending.");
      return;
    }
    setPending(true);
    const data = new FormData();
    data.set("batch", batch.id);
    data.set("file", file);
    if (batch.id === "inc13" && weekEnding) data.set("reportingWeekEnding", weekEnding);
    const response = await fetch("/api/upload", { method: "POST", body: data });
    const payload = (await response.json().catch(() => null)) as
      | {
          error?: string;
          kind?: string;
          colleges?: number;
          students?: number;
          acceleratorSelected?: number;
          fileName?: string;
          skippedSheets?: string[];
          publish?: PublishResult;
        }
      | null;
    setPending(false);
    if (!response.ok) {
      toast.error(payload?.error ?? "Upload failed.");
      return;
    }
    if (payload?.kind === "inc13-performance") {
      toast.success(
        `${payload.fileName ?? file.name} scored for the Inc 13 leaderboard · ${payload.students ?? 0} students`,
      );
      const performancePublish = payload.publish;
      if (performancePublish?.status === "published") {
        setSaved({
          message: "Saved – site updates in ~2 min",
          commitUrl: performancePublish.commitUrl,
        });
      } else if (performancePublish?.status === "skipped") {
        setSaved({ message: "Uploads are temporary – not saved" });
      } else if (performancePublish?.status === "failed") {
        setSaved({ message: `Uploads are temporary – not saved. ${performancePublish.error}` });
      }
      return;
    }
    const skipped =
      payload?.skippedSheets && payload.skippedSheets.length
        ? ` · skipped uncolored: ${payload.skippedSheets.join(", ")}`
        : "";
    toast.success(
      `${payload?.fileName ?? file.name} loaded · ${payload?.colleges ?? 0} colleges, ${payload?.students ?? 0} students, ${payload?.acceleratorSelected ?? 0} accelerator selected${skipped}`,
    );
    const publish = payload?.publish;
    if (publish?.status === "published") {
      toast.success("Saved to GitHub. Vercel redeploys production in about 2 minutes.", { duration: 10000 });
    } else if (publish?.status === "unchanged") {
      toast.info("Data matches what is already on GitHub. Nothing to redeploy.");
    } else if (publish) {
      toast.error(
        `Not saved to GitHub, so this upload disappears on the next deploy. ${
          publish.status === "skipped" ? publish.reason : publish.error
        }`,
        { duration: 15000 },
      );
    }
    setFile(null);
    setTimeout(() => window.location.reload(), publish?.status === "published" ? 2500 : 0);
  }

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-[20px] bg-white p-4 md:p-6"
      style={{ border: "1px solid var(--color-curie-border)", boxShadow: "var(--shadow-card)" }}
    >
      <p className="font-display text-lg font-bold text-[var(--color-navy)]">{batch.label}</p>
      <p className="mt-1 text-sm text-[var(--color-curie-muted)]">
        Current source: {lastFile || batch.sourceSheet}
      </p>
      {batch.id === "inc10" ? (
        <p className="mt-1 text-[12px] text-[var(--color-curie-muted)]">
          3rd Year : Old batch (Feb-Aug 2026) uses <span className="font-semibold">Inc10.0_Student_Facing_Monitoring.xlsx</span>{" "}
          (53 colleges). That is not the overall mastersheet filename.
        </p>
      ) : null}
      {batch.id === "inc13" && temporary ? (
        <p className="mt-3 text-sm font-semibold text-[var(--color-navy)]">Uploads are temporary – not saved</p>
      ) : null}
      {batch.id === "inc13" ? (
        <div className="mt-4">
          <Inc13WeekEndingSelect
            id="inc13-reporting-week-ending"
            value={weekEnding}
            onChange={setWeekEnding}
          />
        </div>
      ) : null}
      <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--color-curie-border)] bg-[var(--color-cream)] px-4 py-6 text-center">
        <Upload className="h-5 w-5 text-[var(--color-navy)]" />
        <span className="mt-2 text-sm font-semibold text-[var(--color-navy)]">
          {file ? file.name : "Drop or choose .xlsx"}
        </span>
        <span className="mt-1 text-[12px] text-[var(--color-curie-muted)]">
          {batch.kind === "enrollment"
            ? "Student Enrollment: Dummy email, Password, Name, College. Color the source tab."
            : "Inc10.0_Student_Facing_Monitoring: College-wise selection and Student Wise - Phase 2. Color those tabs. This is not the Overall Monitoring Mastersheet."}
        </span>
        <input
          type="file"
          accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="sr-only"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        />
      </label>
      <Button type="submit" disabled={pending} className="mt-4 h-11 w-full rounded-full">
        {pending ? "Uploading…" : "Upload and replace this cohort"}
      </Button>
      {saved ? (
        <p className="mt-3 text-sm text-[var(--color-navy)]">
          {saved.message}
          {saved.commitUrl ? (
            <>
              {" "}
              <a href={saved.commitUrl} className="font-semibold underline" target="_blank" rel="noreferrer">
                View commit
              </a>
            </>
          ) : null}
        </p>
      ) : null}
    </form>
  );
}
